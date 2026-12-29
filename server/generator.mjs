function parseKv(input, allowedKeys) {
  const out = {};
  const raw = String(input || "").trim();
  if (!raw) return { ok: true, kv: out };
  for (const part of raw.split(/\s+/)) {
    const idx = part.indexOf("=");
    if (idx <= 0 || idx === part.length - 1) return { ok: false, error: "Invalid token (expected key=value): " + part };
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (!allowedKeys.has(k)) return { ok: false, error: "Unknown key: " + k };
    if (Object.prototype.hasOwnProperty.call(out, k)) return { ok: false, error: "Duplicate key: " + k };
    out[k] = v;
  }
  return { ok: true, kv: out };
}
function parseBool(v, fallback) {
  if (v === undefined) return { ok: true, val: fallback };
  const s = String(v).toLowerCase();
  if (s === "true") return { ok: true, val: true };
  if (s === "false") return { ok: true, val: false };
  return { ok: false, error: "Expected boolean true|false, got: " + v };
}
const ALLOWED = new Set(["clusterName", "publicNetwork", "clusterNetwork", "poolSize", "minSize", "failureDomain"]);
const VALID_DOMAINS = new Set(["host", "rack", "datacenter", "zone"]);
const CIDR_RE = /^\d{1,3}(?:\.\d{1,3}){3}\/(?:[89]|[12]\d|3[0-2])$/;
export function generate({ input = "clusterName=ceph publicNetwork=10.10.0.0/24 clusterNetwork=10.20.0.0/24 poolSize=3 minSize=2 failureDomain=host" } = {}) {
  const parsed = parseKv(input, ALLOWED);
  if (!parsed.ok) return parsed;
  const kv = parsed.kv;
  const clusterName = String(kv.clusterName || "ceph").trim();
  const publicNetwork = String(kv.publicNetwork || "10.10.0.0/24").trim();
  const clusterNetwork = String(kv.clusterNetwork || "10.20.0.0/24").trim();
  const poolSize = Number(kv.poolSize || 3);
  const minSize = Number(kv.minSize || 2);
  const failureDomain = String(kv.failureDomain || "host").trim().toLowerCase();
  if (!/^[a-z][a-z0-9_-]{1,31}$/i.test(clusterName)) return { ok: false, error: "clusterName must be 2..32 alphanumeric slug chars." };
  if (!CIDR_RE.test(publicNetwork) || !CIDR_RE.test(clusterNetwork)) return { ok: false, error: "publicNetwork and clusterNetwork must be valid IPv4 CIDRs." };
  if (!Number.isInteger(poolSize) || poolSize < 3 || poolSize > 5) return { ok: false, error: "poolSize must be an integer 3..5." };
  if (!Number.isInteger(minSize) || minSize < 2 || minSize >= poolSize) return { ok: false, error: "minSize must be >= 2 and < poolSize." };
  if (!VALID_DOMAINS.has(failureDomain)) return { ok: false, error: "failureDomain must be host|rack|datacenter|zone (never osd)." };
  const lines = [
    "[global]",
    "cluster = " + clusterName,
    "public_network = " + publicNetwork,
    "cluster_network = " + clusterNetwork,
    "auth_cluster_required = cephx",
    "auth_service_required = cephx",
    "auth_client_required = cephx",
    "auth_allow_insecure_global_id_reclaim = false",
    "ms_bind_msgr2 = true",
    "mon_allow_pool_delete = false",
    "osd_pool_default_size = " + poolSize,
    "osd_pool_default_min_size = " + minSize,
    "osd_crush_chooseleaf_type = 1",
    "mon_osd_nearfull_ratio = 0.85",
    "mon_osd_backfillfull_ratio = 0.90",
    "mon_osd_full_ratio = 0.95",
    "",
    "[osd]",
    "osd_max_scrubs = 1",
    "osd_scrub_auto_repair = true",
    "",
    "# CRUSH rule template:",
    "rule replicated_" + failureDomain + " {",
    "    id 0",
    "    type replicated",
    "    step take default",
    "    step chooseleaf firstn 0 type " + failureDomain,
    "    step emit",
    "}",
  ];
  return { ok: true, clusterName, publicNetwork, clusterNetwork, poolSize, minSize, failureDomain, code: lines.join("\n") + "\n" };
}
