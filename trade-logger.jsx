import { useState, useEffect } from "react";

const STRATEGIES = ["S&R Bounce", "Breakout", "Range Trade", "Pullback"];
const VERDICTS = ["Act", "Watch"];
const OUTCOMES = ["Open", "Entered", "Passed", "Triggered - Target 1", "Triggered - Target 2", "Stopped Out", "Expired"];

const COLORS = {
  bg: "#0f1117",
  card: "#1a1d27",
  border: "#2a2d3a",
  accent: "#3d7099",
  accentLight: "#4a8ab5",
  orange: "#D15B00",
  green: "#22c55e",
  red: "#ef4444",
  amber: "#f59e0b",
  text: "#e2e8f0",
  muted: "#94a3b8",
  inputBg: "#12151f",
};

const emptyForm = {
  date: new Date().toISOString().split("T")[0],
  ticker: "",
  exchange: "LSE",
  strategy: "S&R Bounce",
  verdict: "Act",
  checklistScore: "",
  entryPrice: "",
  stopPrice: "",
  target1: "",
  target2: "",
  exitPrice: "",
  outcome: "Open",
  notes: "",
};

function calcR(entry, stop, exit) {
  const e = parseFloat(entry);
  const s = parseFloat(stop);
  const x = parseFloat(exit);
  if (!e || !s || !x || e === s) return null;
  const risk = Math.abs(e - s);
  const result = x - e;
  return (result / risk).toFixed(2);
}

function Badge({ outcome }) {
  const map = {
    Open: { bg: "#1e3a5f", color: "#60a5fa", label: "Open" },
    Entered: { bg: "#1e3a5f", color: "#60a5fa", label: "Entered" },
    Passed: { bg: "#2a2d3a", color: "#94a3b8", label: "Passed" },
    "Triggered - Target 1": { bg: "#14532d", color: "#22c55e", label: "T1 Hit ✓" },
    "Triggered - Target 2": { bg: "#14532d", color: "#4ade80", label: "T2 Hit ✓✓" },
    "Stopped Out": { bg: "#450a0a", color: "#ef4444", label: "Stopped" },
    Expired: { bg: "#2a2d3a", color: "#94a3b8", label: "Expired" },
  };
  const s = map[outcome] || map["Open"];
  return (
    <span style={{
      background: s.bg, color: s.color,
      padding: "2px 8px", borderRadius: 4, fontSize: 11, fontWeight: 600,
      whiteSpace: "nowrap"
    }}>{s.label}</span>
  );
}

function RBadge({ r }) {
  if (r === null) return <span style={{ color: COLORS.muted, fontSize: 12 }}>—</span>;
  const v = parseFloat(r);
  const color = v > 0 ? COLORS.green : v < 0 ? COLORS.red : COLORS.muted;
  return <span style={{ color, fontWeight: 700, fontSize: 13 }}>{v > 0 ? "+" : ""}{r}R</span>;
}

function StatCard({ label, value, sub, color }) {
  return (
    <div style={{
      background: COLORS.card, border: `1px solid ${COLORS.border}`,
      borderRadius: 8, padding: "16px 20px", flex: 1, minWidth: 120
    }}>
      <div style={{ color: COLORS.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>{label}</div>
      <div style={{ color: color || COLORS.text, fontSize: 26, fontWeight: 700 }}>{value}</div>
      {sub && <div style={{ color: COLORS.muted, fontSize: 11, marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function Input({ label, value, onChange, type = "text", placeholder, style }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4, ...style }}>
      <label style={{ color: COLORS.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.8 }}>{label}</label>
      <input
        type={type} value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          background: COLORS.inputBg, border: `1px solid ${COLORS.border}`,
          color: COLORS.text, borderRadius: 6, padding: "7px 10px", fontSize: 13,
          outline: "none", width: "100%", boxSizing: "border-box"
        }}
      />
    </div>
  );
}

function Select({ label, value, onChange, options, style }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4, ...style }}>
      <label style={{ color: COLORS.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.8 }}>{label}</label>
      <select
        value={value} onChange={e => onChange(e.target.value)}
        style={{
          background: COLORS.inputBg, border: `1px solid ${COLORS.border}`,
          color: COLORS.text, borderRadius: 6, padding: "7px 10px", fontSize: 13,
          outline: "none", width: "100%", boxSizing: "border-box"
        }}
      >
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}

function generatePDF(trades, stratStats, winRate, avgR, expectancy, wins, losses, resolved) {
  const date = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });

  const outcomeColor = (outcome) => {
    if (outcome.startsWith("Triggered")) return "#16a34a";
    if (outcome === "Stopped Out") return "#dc2626";
    if (outcome === "Passed" || outcome === "Expired") return "#6b7280";
    return "#2563eb";
  };

  const rColor = (r) => {
    if (r === null) return "#6b7280";
    return parseFloat(r) >= 0 ? "#16a34a" : "#dc2626";
  };

  const tradeRows = trades.map(t => {
    const r = t.rMultiple ?? calcR(t.entryPrice, t.stopPrice, t.exitPrice);
    return `
      <tr>
        <td style="font-weight:700">${t.ticker}</td>
        <td>${t.exchange}</td>
        <td>${t.strategy}</td>
        <td>${t.verdict}</td>
        <td>${t.date}</td>
        <td>${t.entryPrice || "—"}</td>
        <td style="color:#dc2626">${t.stopPrice || "—"}</td>
        <td>${t.target1 || "—"}</td>
        <td>${t.target2 || "—"}</td>
        <td>${t.exitPrice || "—"}</td>
        <td style="color:${outcomeColor(t.outcome)};font-weight:600">${t.outcome}</td>
        <td style="color:${rColor(r)};font-weight:700;text-align:center">${r !== null ? (parseFloat(r) > 0 ? "+" : "") + r + "R" : "—"}</td>
      </tr>
      ${t.notes ? `<tr><td colspan="12" style="padding:4px 8px 10px 8px;color:#6b7280;font-size:11px;font-style:italic;border-bottom:1px solid #e5e7eb">${t.notes}</td></tr>` : ""}
    `;
  }).join("");

  const stratRows = stratStats.map(s => `
    <tr>
      <td style="font-weight:600">${s.strategy}</td>
      <td style="text-align:center">${s.total || "—"}</td>
      <td style="text-align:center">${s.total ? s.wins : "—"}</td>
      <td style="text-align:center;color:${s.winRate >= 50 ? "#16a34a" : s.winRate !== null ? "#dc2626" : "#6b7280"};font-weight:${s.winRate !== null ? "700" : "400"}">${s.winRate !== null ? s.winRate + "%" : "—"}</td>
      <td style="text-align:center;color:${s.avgR !== null ? (parseFloat(s.avgR) >= 0 ? "#16a34a" : "#dc2626") : "#6b7280"};font-weight:${s.avgR !== null ? "700" : "400"}">${s.avgR !== null ? (parseFloat(s.avgR) > 0 ? "+" : "") + s.avgR + "R" : "—"}</td>
    </tr>
  `).join("");

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Trade Outcome Report — ${date}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; color: #111; background: #fff; padding: 32px; }
  h1 { font-size: 22px; font-weight: 800; color: #1e3a5f; margin-bottom: 4px; }
  .subtitle { color: #6b7280; font-size: 12px; margin-bottom: 28px; }
  h2 { font-size: 13px; font-weight: 700; color: #374151; text-transform: uppercase; letter-spacing: 0.8px; margin: 24px 0 10px 0; border-bottom: 2px solid #e5e7eb; padding-bottom: 6px; }
  .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 8px; }
  .stat-card { border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px 16px; }
  .stat-label { font-size: 10px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 4px; }
  .stat-value { font-size: 22px; font-weight: 800; }
  .stat-sub { font-size: 10px; color: #6b7280; margin-top: 2px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th { background: #f3f4f6; color: #374151; font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6px; padding: 8px 8px; text-align: left; border-bottom: 2px solid #d1d5db; }
  td { padding: 7px 8px; border-bottom: 1px solid #f3f4f6; vertical-align: top; }
  tr:hover td { background: #f9fafb; }
  .footer { margin-top: 32px; padding-top: 12px; border-top: 1px solid #e5e7eb; color: #9ca3af; font-size: 10px; display: flex; justify-content: space-between; }
  @media print { body { padding: 16px; } @page { margin: 1.5cm; size: A4 landscape; } }
</style>
</head>
<body>
<h1>📊 Trade Outcome Report</h1>
<div class="subtitle">Generated ${date} · ${trades.length} signals logged · ${resolved.length} resolved</div>

<h2>Performance Summary</h2>
<div class="stats-grid">
  <div class="stat-card">
    <div class="stat-label">Total Signals</div>
    <div class="stat-value" style="color:#1e3a5f">${trades.length}</div>
    <div class="stat-sub">${resolved.length} resolved</div>
  </div>
  <div class="stat-card">
    <div class="stat-label">Win Rate</div>
    <div class="stat-value" style="color:${winRate !== null ? (winRate >= 50 ? "#16a34a" : "#dc2626") : "#6b7280"}">${winRate !== null ? winRate + "%" : "—"}</div>
    <div class="stat-sub">${wins.length}W / ${losses.length}L</div>
  </div>
  <div class="stat-card">
    <div class="stat-label">Avg R</div>
    <div class="stat-value" style="color:${avgR !== null ? (parseFloat(avgR) >= 0 ? "#16a34a" : "#dc2626") : "#6b7280"}">${avgR !== null ? (parseFloat(avgR) > 0 ? "+" : "") + avgR + "R" : "—"}</div>
    <div class="stat-sub">per resolved trade</div>
  </div>
  <div class="stat-card">
    <div class="stat-label">Expectancy</div>
    <div class="stat-value" style="color:${expectancy !== null ? (parseFloat(expectancy) > 0 ? "#16a34a" : "#dc2626") : "#6b7280"}">${expectancy !== null ? (parseFloat(expectancy) > 0 ? "+" : "") + expectancy + "R" : "—"}</div>
    <div class="stat-sub">per trade average</div>
  </div>
</div>

<h2>Performance by Strategy</h2>
<table>
  <thead><tr><th>Strategy</th><th>Resolved</th><th>Wins</th><th>Win Rate</th><th>Avg R</th></tr></thead>
  <tbody>${stratRows}</tbody>
</table>

<h2>Trade Log (${trades.length} records)</h2>
<table>
  <thead>
    <tr>
      <th>Ticker</th><th>Exch</th><th>Strategy</th><th>Verdict</th><th>Date</th>
      <th>Entry</th><th>Stop</th><th>T1</th><th>T2</th><th>Exit</th>
      <th>Outcome</th><th>R</th>
    </tr>
  </thead>
  <tbody>${tradeRows}</tbody>
</table>

<div class="footer">
  <span>Trade Outcome Logger · Personal use only</span>
  <span>Printed ${date}</span>
</div>

<script>window.onload = () => { window.print(); }</script>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `trade-report-${new Date().toISOString().split("T")[0]}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function TradeLogger() {
  const [trades, setTrades] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [view, setView] = useState("log"); // log | add | stats | export
  const [editId, setEditId] = useState(null);
  const [filterStrategy, setFilterStrategy] = useState("All");
  const [filterOutcome, setFilterOutcome] = useState("All");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  // Load from persistent storage
  useEffect(() => {
    (async () => {
      try {
        const result = await window.storage.get("trade-logger-v1");
        if (result?.value) setTrades(JSON.parse(result.value));
      } catch (_) {}
      setLoading(false);
    })();
  }, []);

  // Save to persistent storage
  const save = async (updated) => {
    setSaving(true);
    try {
      await window.storage.set("trade-logger-v1", JSON.stringify(updated));
    } catch (_) {}
    setSaving(false);
  };

  const showToast = (msg, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 2500);
  };

  const handleField = (k) => (v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async () => {
    if (!form.ticker) return showToast("Ticker is required", false);
    const id = editId || Date.now().toString();
    const r = calcR(form.entryPrice, form.stopPrice, form.exitPrice);
    const record = { ...form, id, ticker: form.ticker.toUpperCase(), rMultiple: r };
    const updated = editId
      ? trades.map(t => t.id === editId ? record : t)
      : [record, ...trades];
    setTrades(updated);
    await save(updated);
    setForm(emptyForm);
    setEditId(null);
    setView("log");
    showToast(editId ? "Trade updated" : "Trade logged");
  };

  const handleEdit = (trade) => {
    setForm({ ...emptyForm, ...trade });
    setEditId(trade.id);
    setView("add");
  };

  const handleDelete = async (id) => {
    const updated = trades.filter(t => t.id !== id);
    setTrades(updated);
    await save(updated);
    showToast("Trade removed");
  };

  // Stats
  const resolved = trades.filter(t =>
    ["Triggered - Target 1", "Triggered - Target 2", "Stopped Out"].includes(t.outcome)
  );
  const wins = resolved.filter(t => t.outcome.startsWith("Triggered"));
  const losses = resolved.filter(t => t.outcome === "Stopped Out");
  const winRate = resolved.length ? Math.round((wins.length / resolved.length) * 100) : null;
  const rValues = resolved.filter(t => t.rMultiple !== null).map(t => parseFloat(t.rMultiple));
  const avgR = rValues.length ? (rValues.reduce((a, b) => a + b, 0) / rValues.length).toFixed(2) : null;
  const expectancy = winRate !== null && avgR !== null
    ? ((winRate / 100) * parseFloat(avgR) - (1 - winRate / 100) * 1).toFixed(2)
    : null;

  // Per-strategy stats
  const stratStats = STRATEGIES.map(s => {
    const st = resolved.filter(t => t.strategy === s);
    const sw = st.filter(t => t.outcome.startsWith("Triggered"));
    const wr = st.length ? Math.round((sw.length / st.length) * 100) : null;
    const rs = st.filter(t => t.rMultiple !== null).map(t => parseFloat(t.rMultiple));
    const ar = rs.length ? (rs.reduce((a, b) => a + b, 0) / rs.length).toFixed(2) : null;
    return { strategy: s, total: st.length, wins: sw.length, winRate: wr, avgR: ar };
  });

  // Filter
  const filtered = trades.filter(t => {
    if (filterStrategy !== "All" && t.strategy !== filterStrategy) return false;
    if (filterOutcome !== "All" && t.outcome !== filterOutcome) return false;
    return true;
  });

  if (loading) return (
    <div style={{ background: COLORS.bg, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ color: COLORS.muted }}>Loading...</div>
    </div>
  );

  return (
    <div style={{ background: COLORS.bg, minHeight: "100vh", fontFamily: "'Inter', system-ui, sans-serif", color: COLORS.text }}>

      {/* Toast */}
      {toast && (
        <div style={{
          position: "fixed", top: 16, right: 16, zIndex: 999,
          background: toast.ok ? "#14532d" : "#450a0a",
          color: toast.ok ? COLORS.green : COLORS.red,
          border: `1px solid ${toast.ok ? COLORS.green : COLORS.red}`,
          borderRadius: 8, padding: "10px 18px", fontSize: 13, fontWeight: 600,
          boxShadow: "0 4px 20px rgba(0,0,0,0.5)"
        }}>{toast.msg}</div>
      )}

      {/* Header */}
      <div style={{
        background: COLORS.card, borderBottom: `1px solid ${COLORS.border}`,
        padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            background: COLORS.accent, width: 32, height: 32, borderRadius: 8,
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16
          }}>📊</div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Trade Outcome Logger</div>
            <div style={{ color: COLORS.muted, fontSize: 11 }}>
              {trades.length} signals logged{saving ? " · saving..." : ""}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {["log", "stats", "add"].map(v => (
            <button key={v} onClick={() => { setView(v); if (v === "add") { setForm(emptyForm); setEditId(null); } }}
              style={{
                background: view === v ? COLORS.accent : "transparent",
                color: view === v ? "#fff" : COLORS.muted,
                border: `1px solid ${view === v ? COLORS.accent : COLORS.border}`,
                borderRadius: 6, padding: "6px 14px", fontSize: 12, fontWeight: 600,
                cursor: "pointer", textTransform: "capitalize"
              }}>
              {v === "add" ? "+ Log Trade" : v === "log" ? "Trade Log" : "Stats"}
            </button>
          ))}
          <button
            onClick={() => generatePDF(trades, stratStats, winRate, avgR, expectancy, wins, losses, resolved)}
            disabled={trades.length === 0}
            style={{
              background: trades.length === 0 ? "transparent" : "#14532d",
              color: trades.length === 0 ? COLORS.border : COLORS.green,
              border: `1px solid ${trades.length === 0 ? COLORS.border : COLORS.green}`,
              borderRadius: 6, padding: "6px 14px", fontSize: 12, fontWeight: 600,
              cursor: trades.length === 0 ? "not-allowed" : "pointer"
            }}>
            ↓ Download Report
          </button>
          <button
            onClick={() => {
              if (trades.length === 0) return;
              setView("export");
            }}
            disabled={trades.length === 0}
            style={{
              background: "transparent",
              color: trades.length === 0 ? COLORS.border : COLORS.amber,
              border: `1px solid ${trades.length === 0 ? COLORS.border : COLORS.amber}`,
              borderRadius: 6, padding: "6px 14px", fontSize: 12, fontWeight: 600,
              cursor: trades.length === 0 ? "not-allowed" : "pointer"
            }}>
            ⎘ Export JSON
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 16px" }}>

        {/* STATS VIEW */}
        {view === "stats" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <StatCard label="Total Signals" value={trades.length} sub={`${resolved.length} resolved`} />
              <StatCard label="Win Rate" value={winRate !== null ? `${winRate}%` : "—"}
                sub={`${wins.length}W / ${losses.length}L`}
                color={winRate !== null ? (winRate >= 50 ? COLORS.green : COLORS.red) : COLORS.muted} />
              <StatCard label="Avg R" value={avgR !== null ? `${parseFloat(avgR) > 0 ? "+" : ""}${avgR}R` : "—"}
                sub="per resolved trade"
                color={avgR !== null ? (parseFloat(avgR) > 0 ? COLORS.green : COLORS.red) : COLORS.muted} />
              <StatCard label="Expectancy"
                value={expectancy !== null ? `${parseFloat(expectancy) > 0 ? "+" : ""}${expectancy}R` : "—"}
                sub="per trade avg"
                color={expectancy !== null ? (parseFloat(expectancy) > 0 ? COLORS.green : COLORS.red) : COLORS.muted} />
            </div>

            {/* Per strategy */}
            <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, overflow: "hidden" }}>
              <div style={{ padding: "14px 20px", borderBottom: `1px solid ${COLORS.border}`, fontWeight: 600, fontSize: 13 }}>
                Performance by Strategy
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: COLORS.inputBg }}>
                    {["Strategy", "Resolved", "Wins", "Win Rate", "Avg R"].map(h => (
                      <th key={h} style={{ padding: "10px 16px", textAlign: "left", color: COLORS.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.8, fontWeight: 600 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {stratStats.map((s, i) => (
                    <tr key={s.strategy} style={{ borderTop: i > 0 ? `1px solid ${COLORS.border}` : "none" }}>
                      <td style={{ padding: "12px 16px", fontWeight: 600, fontSize: 13 }}>{s.strategy}</td>
                      <td style={{ padding: "12px 16px", color: COLORS.muted, fontSize: 13 }}>{s.total || "—"}</td>
                      <td style={{ padding: "12px 16px", color: COLORS.muted, fontSize: 13 }}>{s.total ? s.wins : "—"}</td>
                      <td style={{ padding: "12px 16px" }}>
                        {s.winRate !== null
                          ? <span style={{ color: s.winRate >= 50 ? COLORS.green : COLORS.red, fontWeight: 700 }}>{s.winRate}%</span>
                          : <span style={{ color: COLORS.muted }}>—</span>}
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <RBadge r={s.avgR} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {resolved.length === 0 && (
              <div style={{ color: COLORS.muted, textAlign: "center", padding: 40, fontSize: 13 }}>
                No resolved trades yet. Stats populate as trades close.
              </div>
            )}
          </div>
        )}

        {/* ADD / EDIT VIEW */}
        {view === "add" && (
          <div style={{ background: COLORS.card, border: `1px solid ${COLORS.border}`, borderRadius: 8, padding: 24, maxWidth: 700 }}>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 20 }}>
              {editId ? "Edit Trade" : "Log New Signal"}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 14 }}>
              <Input label="Date" type="date" value={form.date} onChange={handleField("date")} />
              <Input label="Ticker" value={form.ticker} onChange={handleField("ticker")} placeholder="e.g. LLOY" />
              <Select label="Exchange" value={form.exchange} onChange={handleField("exchange")} options={["LSE", "NYSE", "NASDAQ", "TSX", "Other"]} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14, marginBottom: 14 }}>
              <Select label="Strategy" value={form.strategy} onChange={handleField("strategy")} options={STRATEGIES} />
              <Select label="Verdict" value={form.verdict} onChange={handleField("verdict")} options={VERDICTS} />
              <Input label="Checklist Score" value={form.checklistScore} onChange={handleField("checklistScore")} placeholder="e.g. 4/5" />
            </div>

            <div style={{ borderTop: `1px solid ${COLORS.border}`, margin: "16px 0", paddingTop: 16 }}>
              <div style={{ color: COLORS.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 12 }}>Trade Structure</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 14, marginBottom: 14 }}>
                <Input label="Entry Price" value={form.entryPrice} onChange={handleField("entryPrice")} placeholder="e.g. 107" />
                <Input label="Stop Price" value={form.stopPrice} onChange={handleField("stopPrice")} placeholder="e.g. 103" />
                <Input label="Target 1" value={form.target1} onChange={handleField("target1")} placeholder="e.g. 114" />
                <Input label="Target 2" value={form.target2} onChange={handleField("target2")} placeholder="e.g. 120" />
              </div>
            </div>

            <div style={{ borderTop: `1px solid ${COLORS.border}`, margin: "16px 0", paddingTop: 16 }}>
              <div style={{ color: COLORS.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 12 }}>Outcome (update when trade resolves)</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
                <Select label="Outcome" value={form.outcome} onChange={handleField("outcome")} options={OUTCOMES} />
                <Input label="Exit Price" value={form.exitPrice} onChange={handleField("exitPrice")} placeholder="Fill when closed" />
              </div>
              {form.entryPrice && form.stopPrice && form.exitPrice && (
                <div style={{ color: COLORS.muted, fontSize: 12, marginBottom: 12 }}>
                  R multiple: <RBadge r={calcR(form.entryPrice, form.stopPrice, form.exitPrice)} />
                </div>
              )}
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ color: COLORS.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.8, display: "block", marginBottom: 4 }}>Notes</label>
              <textarea
                value={form.notes} onChange={e => handleField("notes")(e.target.value)}
                placeholder="Candle shape, Pine Script reading, why you took or passed, what happened..."
                rows={3}
                style={{
                  background: COLORS.inputBg, border: `1px solid ${COLORS.border}`,
                  color: COLORS.text, borderRadius: 6, padding: "8px 10px", fontSize: 13,
                  outline: "none", width: "100%", boxSizing: "border-box", resize: "vertical", fontFamily: "inherit"
                }}
              />
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={handleSubmit} style={{
                background: COLORS.accent, color: "#fff", border: "none",
                borderRadius: 6, padding: "10px 24px", fontSize: 13, fontWeight: 700, cursor: "pointer"
              }}>{editId ? "Save Changes" : "Log Trade"}</button>
              <button onClick={() => { setView("log"); setEditId(null); setForm(emptyForm); }} style={{
                background: "transparent", color: COLORS.muted, border: `1px solid ${COLORS.border}`,
                borderRadius: 6, padding: "10px 16px", fontSize: 13, cursor: "pointer"
              }}>Cancel</button>
            </div>
          </div>
        )}

        {/* LOG VIEW */}
        {view === "log" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Filters */}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
              <Select label="" value={filterStrategy} onChange={setFilterStrategy}
                options={["All", ...STRATEGIES]} style={{ minWidth: 160 }} />
              <Select label="" value={filterOutcome} onChange={setFilterOutcome}
                options={["All", ...OUTCOMES]} style={{ minWidth: 160 }} />
              <div style={{ color: COLORS.muted, fontSize: 12, marginLeft: "auto" }}>
                {filtered.length} of {trades.length} trades
              </div>
            </div>

            {filtered.length === 0 && (
              <div style={{
                background: COLORS.card, border: `1px solid ${COLORS.border}`,
                borderRadius: 8, padding: 48, textAlign: "center"
              }}>
                <div style={{ fontSize: 32, marginBottom: 12 }}>📋</div>
                <div style={{ color: COLORS.text, fontWeight: 600, marginBottom: 8 }}>No trades logged yet</div>
                <div style={{ color: COLORS.muted, fontSize: 13, marginBottom: 20 }}>
                  Log a signal after every triage or strategy analysis — even ones you don't enter.
                </div>
                <button onClick={() => setView("add")} style={{
                  background: COLORS.accent, color: "#fff", border: "none",
                  borderRadius: 6, padding: "10px 20px", fontSize: 13, fontWeight: 600, cursor: "pointer"
                }}>Log First Trade</button>
              </div>
            )}

            {/* Trade rows */}
            {filtered.map(trade => {
              const r = trade.rMultiple ?? calcR(trade.entryPrice, trade.stopPrice, trade.exitPrice);
              return (
                <div key={trade.id} style={{
                  background: COLORS.card, border: `1px solid ${COLORS.border}`,
                  borderRadius: 8, padding: "16px 20px"
                }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>

                    {/* Left: identity */}
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                          <span style={{ fontWeight: 800, fontSize: 16 }}>{trade.ticker}</span>
                          <span style={{ color: COLORS.muted, fontSize: 11, background: COLORS.inputBg, padding: "1px 6px", borderRadius: 4 }}>{trade.exchange}</span>
                          <Badge outcome={trade.outcome} />
                        </div>
                        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                          <span style={{ color: COLORS.accentLight, fontSize: 12, fontWeight: 600 }}>{trade.strategy}</span>
                          <span style={{ color: COLORS.muted, fontSize: 12 }}>·</span>
                          <span style={{ color: trade.verdict === "Act" ? COLORS.green : COLORS.amber, fontSize: 12, fontWeight: 600 }}>{trade.verdict}</span>
                          {trade.checklistScore && <>
                            <span style={{ color: COLORS.muted, fontSize: 12 }}>·</span>
                            <span style={{ color: COLORS.muted, fontSize: 12 }}>Score: {trade.checklistScore}</span>
                          </>}
                          <span style={{ color: COLORS.muted, fontSize: 12 }}>·</span>
                          <span style={{ color: COLORS.muted, fontSize: 12 }}>{trade.date}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right: prices + R */}
                    <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
                      {trade.entryPrice && (
                        <div style={{ textAlign: "center" }}>
                          <div style={{ color: COLORS.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: 0.8 }}>Entry</div>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{trade.entryPrice}</div>
                        </div>
                      )}
                      {trade.stopPrice && (
                        <div style={{ textAlign: "center" }}>
                          <div style={{ color: COLORS.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: 0.8 }}>Stop</div>
                          <div style={{ fontSize: 13, color: COLORS.red }}>{trade.stopPrice}</div>
                        </div>
                      )}
                      {trade.target1 && (
                        <div style={{ textAlign: "center" }}>
                          <div style={{ color: COLORS.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: 0.8 }}>T1</div>
                          <div style={{ fontSize: 13, color: COLORS.green }}>{trade.target1}</div>
                        </div>
                      )}
                      {trade.target2 && (
                        <div style={{ textAlign: "center" }}>
                          <div style={{ color: COLORS.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: 0.8 }}>T2</div>
                          <div style={{ fontSize: 13, color: COLORS.green }}>{trade.target2}</div>
                        </div>
                      )}
                      {trade.exitPrice && (
                        <div style={{ textAlign: "center" }}>
                          <div style={{ color: COLORS.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: 0.8 }}>Exit</div>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{trade.exitPrice}</div>
                        </div>
                      )}
                      <div style={{ textAlign: "center", minWidth: 40 }}>
                        <div style={{ color: COLORS.muted, fontSize: 10, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 2 }}>R</div>
                        <RBadge r={r} />
                      </div>

                      {/* Actions */}
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={() => handleEdit(trade)} style={{
                          background: "transparent", color: COLORS.muted, border: `1px solid ${COLORS.border}`,
                          borderRadius: 5, padding: "5px 10px", fontSize: 11, cursor: "pointer"
                        }}>Edit</button>
                        <button onClick={() => handleDelete(trade.id)} style={{
                          background: "transparent", color: COLORS.red, border: `1px solid #450a0a`,
                          borderRadius: 5, padding: "5px 10px", fontSize: 11, cursor: "pointer"
                        }}>×</button>
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  {trade.notes && (
                    <div style={{
                      marginTop: 10, padding: "8px 12px",
                      background: COLORS.inputBg, borderRadius: 6,
                      color: COLORS.muted, fontSize: 12, lineHeight: 1.5
                    }}>{trade.notes}</div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {/* EXPORT VIEW */}
        {view === "export" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{
              background: "#1a2235", border: "1px solid #2a3a6a",
              borderRadius: 8, padding: "14px 18px"
            }}>
              <div style={{ color: "#93c5fd", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                How to generate your PDF report
              </div>
              <div style={{ color: COLORS.muted, fontSize: 12, lineHeight: 1.6 }}>
                1. Select all the text in the box below (click inside it, then Ctrl+A or Cmd+A)<br/>
                2. Copy it (Ctrl+C or Cmd+C)<br/>
                3. Go to Claude chat and say <strong style={{ color: COLORS.text }}>"generate PDF report"</strong> then paste the data
              </div>
            </div>
            <div style={{ position: "relative" }}>
              <textarea
                readOnly
                value={JSON.stringify(trades, null, 2)}
                onClick={e => e.target.select()}
                rows={20}
                style={{
                  background: COLORS.inputBg, border: `1px solid ${COLORS.border}`,
                  color: "#a5f3fc", borderRadius: 8, padding: "14px",
                  fontSize: 11, fontFamily: "monospace", width: "100%",
                  boxSizing: "border-box", resize: "vertical", lineHeight: 1.5,
                  outline: "none"
                }}
              />
              <div style={{ color: COLORS.muted, fontSize: 11, marginTop: 6 }}>
                Click inside the box to select all · {trades.length} trade{trades.length !== 1 ? "s" : ""} · {JSON.stringify(trades).length} characters
              </div>
            </div>
            <button
              onClick={() => setView("log")}
              style={{
                background: "transparent", color: COLORS.muted,
                border: `1px solid ${COLORS.border}`, borderRadius: 6,
                padding: "8px 16px", fontSize: 12, cursor: "pointer", alignSelf: "flex-start"
              }}>
              ← Back to Trade Log
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
