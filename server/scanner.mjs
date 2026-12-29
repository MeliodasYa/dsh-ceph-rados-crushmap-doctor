import path from "node:path";

const EXTS = new Set([
  ".js", ".mjs", ".cjs", ".ts", ".json", ".yml", ".yaml", ".sh", ".bash",
  ".caddy", ".vcl", ".conf", ".cfg", ".ini", ".toml", ".env",
  ".vol", ".crush", ".txt", ".service", ".timer", ".socket", ".unit", ".params", ".rules",
]);
const BASENAMES = new Set([
  "caddyfile", "default.vcl", "varnish.params", "ceph.conf", "crush.txt",
  "glusterd.vol", "fstab", "zfs.conf", "lvm.conf", "mdadm.conf", "sysctl.conf",
  "minio.env", "corosync.conf", "datacenter.cfg", "resources.cfg", "groups.cfg",
  "vm_config.json", "firecracker.json", "config.toml", "hosts.toml", "seccomp.json",
  "dockerfile", "makefile",
]);

export function isEligibleFile(filePath) {
  const norm = String(filePath || "").toLowerCase();
  const base = path.basename(norm);
  if (norm.endsWith(".d.ts") || norm.endsWith(".min.js") || base === "package-lock.json" || base === "last-scan.json") return false;
  if (BASENAMES.has(base)) return true;
  return EXTS.has(path.extname(norm));
}

function codeLines(text, ext, fileLabel = "") {
  let src = String(text || "");
  const lower = String(ext || "").toLowerCase();
  const base = path.basename(String(fileLabel || "").toLowerCase());
  const isVcl = lower === ".vcl" || base === "default.vcl";
  const isSlashLang = isVcl || lower === ".js" || lower === ".mjs" || lower === ".cjs" || lower === ".ts";
  const isIniLike = lower === ".ini" || lower === ".service" || lower === ".timer" || lower === ".socket" || lower === ".unit" || base === "ceph.conf";

  if (isSlashLang) {
    src = src.replace(/(^|[ \t])\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
  }

  return src.split(/\r?\n/).map((line) => {
    if (/^\s*#!/.test(line)) return line;
    if (/^\s*#/.test(line)) return "";
    if (isIniLike && /^\s*;/.test(line)) return "";
    let out = line;
    if (isSlashLang) {
      out = out.replace(/(^|[^:"'\\])\/\/.*$/, "$1");
    }
    if (lower !== ".json") {
      out = out.replace(/(^|\s)#(?![!{]).*$/, "$1");
    }
    return out;
  });
}

export function scanText(rawText, fileLabel = "ceph.conf") {
  const ext = path.extname(String(fileLabel).toLowerCase());
  const rawLines = String(rawText || "").split(/\r?\n/);
  const lines = codeLines(rawText, ext, fileLabel);
  const findings = [];
  const push = (ruleId, severity, i, col, message, fixHint) => {
    findings.push({ ruleId, severity, file: fileLabel, line: i + 1, column: Math.max(1, col + 1), snippet: String(rawLines[i] || "").trim().slice(0, 140), message, fixHint });
  };
  let fSize = false, fCrush = false, fAuth = false, fDel = false, fScrub = false;

  for (let i = 0; i < lines.length; i += 1) {
    const code = lines[i];
    if (!code.trim()) continue;
    if (!fSize && (/\bosd_pool_default_size\s*=\s*[12]\b/i.test(code) || /\bosd_pool_default_min_size\s*=\s*1\b/i.test(code) || /\bceph\s+osd\s+pool\s+set\b[^\n]*\b(?:min_size\s+1|size\s+[12])\b/i.test(code) || /["']?(?:min_size|osd_pool_default_min_size)["']?\s*[:=]\s*["']?1["']?(?:\s|,|$)/i.test(code))) {
      fSize = true;
      push("CEPH_POOL_SIZE_OR_MIN_SIZE_UNSAFE", "CRITICAL", i, 0,
        "Ceph pool uses size<=2 or min_size=1, risking split-brain writes and unrecoverable PGs on drive loss.",
        "Use osd_pool_default_size = 3 and osd_pool_default_min_size = 2 for replicated pools.");
    }
    if (!fCrush && (/\bstep\s+choose(?:leaf)?\s+firstn\s+\d+\s+type\s+osd\b/i.test(code) || /\bosd_crush_chooseleaf_type\s*=\s*0\b/i.test(code) || /["']?failureDomain["']?\s*[:=]\s*["']?osd["']?/i.test(code))) {
      fCrush = true;
      push("CEPH_CRUSH_OSD_FAILURE_DOMAIN", "CRITICAL", i, 0,
        "CRUSH rule uses OSD as failure domain, allowing multiple replicas on the same physical host.",
        "Set osd_crush_chooseleaf_type = 1 and CRUSH step chooseleaf firstn 0 type host (or rack).");
    }
    if (!fAuth && (/\bauth_(?:cluster|service|client)_required\s*=\s*none\b/i.test(code) || /\bauth_allow_insecure_global_id_reclaim\s*=\s*true\b/i.test(code) || /\bms_bind_msgr2\s*=\s*false\b/i.test(code))) {
      fAuth = true;
      push("CEPH_AUTH_DISABLED_OR_INSECURE_MSGR", "CRITICAL", i, 0,
        "Ceph disables cephx auth, allows insecure global_id reclaim (CVE-2021-20288), or disables msgr2.",
        "Require cephx on cluster/service/client, enable ms_bind_msgr2 = true, and set auth_allow_insecure_global_id_reclaim = false.");
    }
    if (!fDel && (/\bmon_allow_pool_delete\s*=\s*true\b/i.test(code) || /\bmon_osd_full_ratio\s*=\s*(?:0\.9[89]|1(?:\.0+)?)\b/i.test(code) || /\bosd_failsafe_full_ratio\s*=\s*(?:0\.99|1(?:\.0+)?)\b/i.test(code))) {
      fDel = true;
      push("CEPH_POOL_DELETE_OR_EXTREME_FULL_RATIO", "HIGH", i, 0,
        "mon_allow_pool_delete is enabled permanently or full_ratio >= 0.98 leaves zero headroom before OSD lockup.",
        "Set mon_allow_pool_delete = false and keep mon_osd_full_ratio <= 0.95 with nearfull <= 0.85.");
    }
    if (!fScrub && (/\bceph\s+osd\s+set\s+(?:noscrub|nodeep-scrub|norebalance|noout)\b/i.test(code) || /\bosd_max_scrubs\s*=\s*0\b/i.test(code) || /\bosd_scrub_auto_repair\s*=\s*false\b/i.test(code))) {
      fScrub = true;
      push("CEPH_SCRUB_OR_RECOVERY_FLAG_DISABLED", "HIGH", i, 0,
        "Ceph scrubbing or auto-repair is disabled or cluster recovery flags (noscrub/noout) are hardcoded.",
        "Keep scrubbing enabled with osd_max_scrubs >= 1 and osd_scrub_auto_repair = true.");
    }
  }
  return findings;
}
