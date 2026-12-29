/**
 * dsh-ceph-rados-crushmap-doctor — Browser UI (Apple HIG Ceph RADOS & CRUSH Doctor Workbench, zero external deps).
 */
window.__ModuleLoader__.load({
  id: "dsh-ceph-rados-crushmap-doctor",
  factory: (require) => {
    const React = require("react");
    const { useState, useEffect, useCallback } = React;
    const h = React.createElement;

    const PANEL_ID = "dsh-ceph-rados-crushmap-doctor-panel";
    const SIDE_ID = "dsh-ceph-rados-crushmap-doctor-side";
    const API_BASE = "/dsh-ceph-rados-crushmap-doctor/api";
    const STYLE_ID = "dsh-ceph-rados-crushmap-doctor-style";

    const I18N = {
      "en": {
        "filesScanned": "Files",
        "critical": "Critical",
        "liveAlerts": "Live Alerts",
        "scanning": "Auditing...",
        "title": "Ceph RADOS & CRUSH Doctor",
        "subtitle": "3x / min_size 2 · Host/Rack CRUSH · CephX + msgr2 · Safe Full Ratios · Scrub Active",
        "auditTab": "Ceph Issues",
        "guardTab": "ceph.conf Gen",
        "hits": "Ceph Issues",
        "scanBtn": "Audit Ceph",
        "genBtn": "Generate ceph.conf",
        "noScan": "Click Audit Ceph to catch min_size=1 risks, OSD-domain CRUSH maps, and disabled cephx.",
        "cleanMsg": "3-way replication, host/rack CRUSH, cephx + msgr2, safe full ratios, and active scrubbing set."
      },
      "zh": {
        "filesScanned": "已扫文件",
        "critical": "高危",
        "liveAlerts": "写入告警",
        "scanning": "正在审计...",
        "title": "Ceph RADOS / CRUSH 诊断",
        "subtitle": "三副本与 min_size 2 · 主机/机架故障域 · CephX + msgr2 · 安全满盘阈值 · 巡检开启",
        "auditTab": "集群与数据隐患",
        "guardTab": "加固 ceph.conf",
        "hits": "Ceph 隐患",
        "scanBtn": "审计 Ceph 集群",
        "genBtn": "生成规范 ceph.conf",
        "noScan": "点击「审计 Ceph 集群」，拦住 min_size=1、OSD 级故障域与关闭认证巡检等高危配置。",
        "cleanMsg": "三副本最小写 2、主机级 CRUSH、CephX/msgr2 加密与安全满盘阈值均已就位！"
      }
    };

    const CSS = `
.crc-root { --crc-bg:#f5f5f7; --crc-surface:#ffffff; --crc-glass:rgba(255,255,255,0.78); --crc-fill:rgba(118,118,128,0.12); --crc-border:rgba(60,60,67,0.12); --crc-text:#1d1d1f; --crc-text-2:rgba(29,29,31,0.68); --crc-blue:#0071e3; --crc-green:#248a3d; --crc-red:#d70015; --crc-red-tint:rgba(255,59,48,0.14); --crc-font:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","PingFang SC",sans-serif; --crc-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace; font-family:var(--crc-font); color:var(--crc-text); background:var(--crc-bg); height:100%; display:flex; flex-direction:column; overflow:hidden; -webkit-font-smoothing:antialiased; }
html.dark .crc-root,[data-theme="dark"] .crc-root,[data-color-mode="dark"] .crc-root { --crc-bg:#000000; --crc-surface:#1c1c1e; --crc-glass:rgba(28,28,30,0.78); --crc-fill:rgba(118,118,128,0.24); --crc-border:rgba(255,255,255,0.12); --crc-text:#f5f5f7; --crc-text-2:rgba(245,245,247,0.70); --crc-blue:#0a84ff; --crc-green:#30d158; --crc-red:#ff453a; --crc-red-tint:rgba(255,69,58,0.18); }
@media (prefers-color-scheme:dark) { .crc-root { --crc-bg:#000000; --crc-surface:#1c1c1e; --crc-glass:rgba(28,28,30,0.78); --crc-fill:rgba(118,118,128,0.24); --crc-border:rgba(255,255,255,0.12); --crc-text:#f5f5f7; --crc-text-2:rgba(245,245,247,0.70); --crc-blue:#0a84ff; --crc-green:#30d158; --crc-red:#ff453a; --crc-red-tint:rgba(255,69,58,0.18); } }
.crc-num { font-variant-numeric:tabular-nums; }
.crc-bar { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:12px 16px; background:var(--crc-glass); backdrop-filter:blur(20px) saturate(180%); border-bottom:1px solid var(--crc-border); flex-wrap:wrap; }
.crc-seg { display:inline-flex; padding:2px; gap:2px; background:var(--crc-fill); border-radius:10px; }
.crc-seg button { border:0; background:transparent; color:var(--crc-text-2); font-size:12px; font-weight:500; padding:4px 10px; border-radius:8px; cursor:pointer; }
.crc-seg button[aria-selected="true"] { background:var(--crc-surface); color:var(--crc-text); box-shadow:0 1px 3px rgba(0,0,0,0.12); }
.crc-btn { border:0; border-radius:9999px; font-size:12px; font-weight:500; padding:6px 13px; cursor:pointer; background:var(--crc-fill); color:var(--crc-text); }
.crc-btn-primary { background:var(--crc-blue); color:#fff; }
.crc-body { flex:1; overflow-y:auto; padding:14px 16px; display:flex; flex-direction:column; gap:12px; }
.crc-bento { display:grid; grid-template-columns:repeat(auto-fit,minmax(135px,1fr)); gap:10px; }
.crc-card { background:var(--crc-surface); border:1px solid var(--crc-border); border-radius:14px; padding:13px 15px; }
.crc-kpi-label { font-size:11px; color:var(--crc-text-2); font-weight:500; }
.crc-kpi-val { font-size:21px; font-weight:600; letter-spacing:-0.025em; margin-top:3px; }
.crc-pill { display:inline-flex; align-items:center; gap:6px; padding:3px 9px; border-radius:9999px; font-size:11px; font-weight:600; border:1px solid var(--crc-border); background:var(--crc-fill); cursor:pointer; }
.crc-badge { display:inline-flex; align-items:center; padding:2px 8px; border-radius:9999px; font-size:11px; font-weight:600; }
.crc-area { width:100%; min-height:110px; box-sizing:border-box; background:var(--crc-fill); border:1px solid transparent; border-radius:10px; padding:9px 11px; color:var(--crc-text); font-family:var(--crc-mono); font-size:12px; outline:none; resize:vertical; }
`;

    function ensureStyle() { if (typeof document !== "undefined" && !document.getElementById(STYLE_ID)) { const el = document.createElement("style"); el.id = STYLE_ID; el.textContent = CSS; document.head.appendChild(el); } }
    function GlyphIcon({ size = 18 }) {
      return h("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.75, strokeLinecap: "round", strokeLinejoin: "round" },
        h("path", { d: "M12 4L19 8L19 16L12 20L5 16L5 8L12 4M12 8L16 12L12 16L8 12L12 8" })
      );
    }
    async function apiFetch(route, opts = {}) { const res = await fetch(`${API_BASE}${route}`, { headers: { "Content-Type": "application/json", ...(opts.headers || {}) }, ...opts }); return res.json(); }
    class ErrorBoundary extends React.Component {
      constructor(props) { super(props); this.state = { error: null }; }
      static getDerivedStateFromError(error) { return { error }; }
      render() { return this.state.error ? h("div", { className: "crc-root", style: { padding: 16 } }, String(this.state.error.message || this.state.error)) : this.props.children; }
    }

    function MainPanel({ defaultLang = "zh" }) {
      const [lang, setLang] = useState(defaultLang);
      const t = I18N[lang] || I18N.en;
      const [tab, setTab] = useState("audit");
      const [state, setState] = useState(null);
      const [scan, setScan] = useState(null);
      const [ifaceIn, setIfaceIn] = useState("clusterName=ceph publicNetwork=10.10.0.0/24 clusterNetwork=10.20.0.0/24 poolSize=3 minSize=2 failureDomain=host");
      const [gRes, setGRes] = useState(null);
      const [busy, setBusy] = useState(false);

      useEffect(() => { ensureStyle(); }, []);
      const refresh = useCallback(async () => { try { const r = await apiFetch("/state"); if (r?.ok) { setState(r); if (r.lastScan) setScan(r.lastScan); } } catch {} }, []);
      useEffect(() => { refresh(); }, [refresh]);

      async function runScan() { setBusy(true); try { const r = await apiFetch("/scan", { method: "POST", body: JSON.stringify({}) }); if (r?.ok) setScan(r); } finally { setBusy(false); } }
      async function genGuard() { setBusy(true); try { setGRes(await apiFetch("/generate", { method: "POST", body: JSON.stringify({ input: ifaceIn }) })); } finally { setBusy(false); } }

      return h("div", { className: "crc-root" },
        h("div", { className: "crc-bar" },
          h("div", { style: { display: "flex", alignItems: "center", gap: 10 } }, h(GlyphIcon, { size: 19 }),
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 600, letterSpacing: "-0.02em" } }, t.title), h("div", { style: { fontSize: 11, color: "var(--crc-text-2)" } }, t.subtitle))
          ),
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { className: "crc-seg" },
              h("button", { "aria-selected": tab === "audit", onClick: () => setTab("audit") }, t.auditTab),
              h("button", { "aria-selected": tab === "guard", onClick: () => setTab("guard") }, t.guardTab)
            ),
            h("button", { className: "crc-btn", onClick: () => setLang(lang === "zh" ? "en" : "zh") }, lang === "zh" ? "EN" : "中文"),
            h("button", { className: "crc-btn crc-btn-primary", disabled: busy, onClick: runScan }, busy ? t.scanning : t.scanBtn)
          )
        ),
        h("div", { className: "crc-body" },
          h("div", { className: "crc-bento crc-num" },
            h("div", { className: "crc-card" }, h("div", { className: "crc-kpi-label" }, t.filesScanned), h("div", { className: "crc-kpi-val" }, scan?.filesScanned ?? 0)),
            h("div", { className: "crc-card" }, h("div", { className: "crc-kpi-label" }, t.hits), h("div", { className: "crc-kpi-val", style: { color: (scan?.totalFindings || 0) > 0 ? "var(--crc-red)" : "var(--crc-green)" } }, scan?.totalFindings ?? 0)),
            h("div", { className: "crc-card" }, h("div", { className: "crc-kpi-label" }, t.critical), h("div", { className: "crc-kpi-val", style: { color: (scan?.criticalCount || 0) > 0 ? "var(--crc-red)" : "var(--crc-text)" } }, scan?.criticalCount ?? 0)),
            h("div", { className: "crc-card" }, h("div", { className: "crc-kpi-label" }, t.liveAlerts), h("div", { className: "crc-kpi-val" }, state?.liveAlerts?.length ?? 0))
          ),
          tab === "audit" && (!scan ? h("div", { className: "crc-card", style: { color: "var(--crc-text-2)", fontSize: 13 } }, t.noScan)
            : scan.totalFindings === 0 ? h("div", { className: "crc-card", style: { color: "var(--crc-green)", fontSize: 13, fontWeight: 500 } }, t.cleanMsg)
            : h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
                ...scan.findings.slice(0, 60).map((f, idx) => h("div", { key: idx, className: "crc-card" },
                  h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
                    h("span", { style: { fontFamily: "var(--crc-mono)", fontWeight: 600, fontSize: 12.5 } }, `${f.file}:${f.line}:${f.column}`),
                    h("span", { className: "crc-badge", style: { background: "var(--crc-red-tint)", color: "var(--crc-red)" } }, `${f.severity} · ${f.ruleId}`)
                  ),
                  h("div", { style: { fontSize: 12, color: "var(--crc-text-2)", marginTop: 4 } }, f.message),
                  h("div", { style: { fontSize: 11.5, color: "var(--crc-green)", marginTop: 4 } }, f.fixHint)
                )))),
          tab === "guard" && h("div", { className: "crc-card", style: { display: "flex", flexDirection: "column", gap: 10 } },
            h("textarea", { className: "crc-area", value: ifaceIn, onChange: (e) => setIfaceIn(e.target.value) }),
            h("div", null, h("button", { className: "crc-btn crc-btn-primary", disabled: busy, onClick: genGuard }, t.genBtn)),
            gRes && h("pre", { style: { fontFamily: "var(--crc-mono)", fontSize: 11.5, background: "var(--crc-fill)", padding: "8px 10px", borderRadius: 10, margin: 0, overflowX: "auto" } }, gRes.code || JSON.stringify(gRes, null, 2))
          )
        )
      );
    }

    function HeaderPill({ onClick }) {
      const [scan, setScan] = useState(null);
      useEffect(() => { ensureStyle(); let a = true; const l = async () => { try { const r = await apiFetch("/state"); if (a && r?.ok) setScan(r.lastScan); } catch {} }; l(); const t = setInterval(l, 15000); return () => { a = false; clearInterval(t); }; }, []);
      const c = scan?.totalFindings ?? 0;
      return h("button", { className: "crc-pill crc-num", onClick, title: "Open Ceph RADOS & CRUSH Doctor" },
        h("span", { style: { width: 7, height: 7, borderRadius: "50%", background: !scan ? "#8e8e93" : c > 0 ? "#ff3b30" : "#34c759", display: "inline-block" } }),
        h("span", null, scan ? `CEPH · ${c} issues` : "CEPH · Ready")
      );
    }

    function apply(ctx) {
      const lang = String(ctx?.locale?.current || (typeof navigator !== "undefined" ? navigator.language : "zh")).toLowerCase().startsWith("zh") ? "zh" : "en";
      const wrap = () => () => h(ErrorBoundary, null, h(MainPanel, { defaultLang: lang }));
      try {
        ctx.slots?.inject?.("main", function* () { yield ctx.slots.register({ name: "main", key: PANEL_ID }, wrap()); });
        ctx.slots?.inject?.("sidebar.panellist", () => ctx.slots.register({ name: "sidebar.panellist", id: PANEL_ID, order: 1275, label: () => "Ceph RADOS & CRUSH Doctor" }, () => h(GlyphIcon, { size: 18 })));
      } catch {}
      try {
        ctx.effect?.(() => ctx.sidebarRightTabs?.register?.({
          id: SIDE_ID, kind: SIDE_ID, priority: "extension", title: () => "Ceph RADOS & CRUSH Doctor",
          guide: [{ id: "crcguide", order: 1265, title: () => "Ceph RADOS & CRUSH Doctor", description: () => "Ceph RADOS Replication Safety, CRUSH Failure-Domain & CephX Hardening Auditor" }],
        }), "dsh-ceph-rados-crushmap-doctor: side tab");
        ctx.slots?.inject?.("sidebar.right.pane.tab", () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: SIDE_ID }, wrap()));
        ctx.slots?.inject?.("conversation.session.header.utilities", () => ctx.slots.register({ name: "conversation.session.header.utilities", id: "dsh-ceph-rados-crushmap-doctor-hdr", order: 1247 }, () =>
          h(HeaderPill, { onClick: () => ctx.sidebarRight?.open?.({ kind: SIDE_ID }) || ctx.layout?.openPanel?.(PANEL_ID) })
        ));
      } catch {}
    }

    return { apply, inject: ["slots", "locale", "sidebarRightTabs", "sidebarRight", "layout"] };
  },
});
