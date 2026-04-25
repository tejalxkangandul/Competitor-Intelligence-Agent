import { useState, useEffect, useRef } from "react";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";

// ─── Parser ──────────────────────────────────────────────────────────────
function extract(text, tag) {
  const open = `<${tag}>`, close = `</${tag}>`;
  const s = text.indexOf(open);
  if (s === -1) return "";
  const from = s + open.length;
  const e = text.indexOf(close, from);
  return text.slice(from, e !== -1 ? e : text.length).trim();
}

function extractList(text, tag) {
  const block = extract(text, tag);
  if (!block) return [];
  return block.split("\n").map(l => l.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
}

function extractCompetitors(text) {
  const block = extract(text, "competitors");
  if (!block) return [];
  return block.split("|").map(c => {
    const idx = c.indexOf(":");
    if (idx === -1) return null;
    return { name: c.slice(0, idx).trim(), desc: c.slice(idx + 1).trim() };
  }).filter(Boolean);
}

function extractMatrix(text) {
  const block = extract(text, "competitive_matrix");
  if (!block) return [];
  return block.split("|").map(row => {
    const colonIdx = row.indexOf(":");
    if (colonIdx === -1) return null;
    const feature = row.slice(0, colonIdx).trim();
    const entries = row.slice(colonIdx + 1).split(",").map(e => {
      const [name, val] = e.split("=");
      return { name: name?.trim(), score: parseInt(val) || 5 };
    });
    return { feature, entries };
  }).filter(Boolean);
}

function extractRisks(text) {
  return extractList(text, "risk_factors").map(r => {
    const match = r.match(/^\[(HIGH|MEDIUM|LOW)\]\s*(.*)/);
    if (match) return { level: match[1], text: match[2] };
    return { level: "MEDIUM", text: r };
  });
}

function parseReport(text) {
  return {
    summary: extract(text, "summary"),
    marketNarrative: extract(text, "market_narrative"),
    competitors: extractCompetitors(text),
    matrix: extractMatrix(text),
    strengths: extractList(text, "strengths"),
    weaknesses: extractList(text, "weaknesses"),
    gaps: extractList(text, "gaps"),
    recommendations: extractList(text, "recommendations"),
    patterns: extractList(text, "pattern_signals"),
    risks: extractRisks(text),
    scores: {
      market: parseInt(extract(text, "market_score")) || 70,
      opportunity: parseInt(extract(text, "opportunity_score")) || 68,
      threat: parseInt(extract(text, "threat_score")) || 55,
      moat: parseInt(extract(text, "moat_score")) || 61,
      timing: parseInt(extract(text, "timing_score")) || 74,
    },
    raw: text,
  };
}

// ─── Styles ──────────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=IBM+Plex+Mono:wght@300;400;500&display=swap');

*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}

:root{
  --bg:#05050a;--s1:#0c0c14;--s2:#111118;--s3:#18181f;
  --b1:#1c1c28;--b2:#262636;
  --green:#00e87a;--orange:#ff6b2b;--purple:#9d7dff;--red:#ff3d5a;--blue:#38b6ff;
  --text:#ddddf0;--muted:#52526e;--soft:#9090b0;
  --font-display:'Syne',sans-serif;--font-mono:'IBM Plex Mono',monospace;
}

body{background:var(--bg);color:var(--text);font-family:var(--font-mono);min-height:100vh;overflow-x:hidden}

.grid-bg{position:fixed;inset:0;pointer-events:none;z-index:0;
  background-image:linear-gradient(var(--b1) 1px,transparent 1px),linear-gradient(90deg,var(--b1) 1px,transparent 1px);
  background-size:48px 48px;opacity:0.25}

.grain{position:fixed;inset:0;pointer-events:none;z-index:200;opacity:0.025;
  background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}

.app{position:relative;z-index:1;max-width:1160px;margin:0 auto;padding:44px 24px 100px}

.hdr{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:52px;animation:fadeD .6s ease both}
.hdr-l{display:flex;flex-direction:column;gap:10px}
.badge{display:inline-flex;align-items:center;gap:7px;background:rgba(0,232,122,.07);
  border:1px solid rgba(0,232,122,.18);color:var(--green);padding:5px 12px;border-radius:5px;
  font-size:10px;letter-spacing:2.5px;text-transform:uppercase;width:fit-content}
.badge-dot{width:6px;height:6px;border-radius:50%;background:var(--green);animation:blink 2s infinite}
.ttl{font-family:var(--font-display);font-size:clamp(30px,4.5vw,52px);font-weight:800;line-height:1.05;letter-spacing:-1.5px}
.ttl em{color:var(--green);font-style:normal}
.sub{color:var(--muted);font-size:12px;line-height:1.7;max-width:380px}

.hdr-r{display:flex;flex-direction:column;gap:12px;align-items:flex-end}
.stat-row{display:flex;gap:10px}
.stat{display:flex;flex-direction:column;align-items:center;gap:3px;
  padding:14px 18px;border:1px solid var(--b1);border-radius:10px;background:var(--s1)}
.stat-n{font-family:var(--font-display);font-size:22px;font-weight:800;color:var(--green)}
.stat-l{font-size:9px;color:var(--muted);letter-spacing:1.5px;text-transform:uppercase}

.srv{display:inline-flex;align-items:center;gap:8px;padding:7px 14px;
  border-radius:8px;border:1px solid var(--b1);background:var(--s1);
  font-size:11px;margin-bottom:28px;animation:fadeU .4s ease both}
.srv-dot{width:7px;height:7px;border-radius:50%;flex-shrink:0}
.srv-dot.online{background:var(--green);box-shadow:0 0 7px var(--green);animation:blink 2s infinite}
.srv-dot.offline{background:var(--red)}
.srv-dot.checking{background:var(--muted);animation:blink 1s infinite}

.inp-box{background:var(--s1);border:1px solid var(--b1);border-radius:18px;
  padding:32px;margin-bottom:36px;animation:fadeU .6s .15s ease both}
.sec-lbl{font-size:9px;letter-spacing:2.5px;text-transform:uppercase;color:var(--muted);
  margin-bottom:18px;display:flex;align-items:center;gap:10px}
.sec-lbl::after{content:'';flex:1;height:1px;background:var(--b1)}

.row{display:flex;gap:12px;margin-bottom:14px}
.iw{flex:1;display:flex;flex-direction:column;gap:6px}
.iw label{font-size:9px;color:var(--muted);letter-spacing:1.5px;text-transform:uppercase}
.inp{width:100%;background:var(--bg);border:1px solid var(--b1);border-radius:9px;
  padding:13px 16px;color:var(--text);font-family:var(--font-mono);font-size:13px;
  outline:none;transition:border-color .2s,box-shadow .2s}
.inp:focus{border-color:var(--green);box-shadow:0 0 0 3px rgba(0,232,122,.07)}
.inp::placeholder{color:var(--muted)}

.depth-row{display:flex;gap:8px;margin-bottom:18px}
.depth-btn{flex:1;padding:10px;border-radius:8px;border:1px solid var(--b1);
  background:var(--bg);color:var(--muted);font-family:var(--font-mono);font-size:12px;
  cursor:pointer;transition:all .15s;text-align:center}
.depth-btn:hover{border-color:var(--purple);color:var(--purple)}
.depth-btn.active{background:rgba(157,125,255,.1);border-color:var(--purple);color:var(--purple)}

.tags{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:20px}
.tag{padding:5px 12px;border-radius:5px;font-size:11px;cursor:pointer;
  border:1px solid var(--b1);color:var(--muted);transition:all .15s;background:var(--bg)}
.tag:hover{border-color:var(--green);color:var(--green)}
.tag.on{background:rgba(0,232,122,.09);border-color:var(--green);color:var(--green)}

.run-btn{width:100%;padding:17px;background:var(--green);color:var(--bg);
  border:none;border-radius:11px;cursor:pointer;
  font-family:var(--font-display);font-size:15px;font-weight:700;
  transition:all .2s;letter-spacing:.3px}
.run-btn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 10px 36px rgba(0,232,122,.28)}
.run-btn:disabled{opacity:.35;cursor:not-allowed;transform:none}
.run-btn.offline{background:var(--s3);color:var(--muted);border:1px solid var(--b2)}

.loading{border:1px solid var(--b1);border-radius:18px;padding:52px 32px;
  text-align:center;background:var(--s1);animation:fadeU .4s ease both}
.orb{width:68px;height:68px;border-radius:50%;border:2px solid var(--b2);
  border-top-color:var(--green);animation:spin 1s linear infinite;
  margin:0 auto 28px;box-shadow:0 0 36px rgba(0,232,122,.18)}
.steps{display:flex;flex-direction:column;gap:7px;max-width:320px;margin:24px auto 0}
.step{display:flex;align-items:center;gap:10px;font-size:12px;color:var(--muted);
  padding:8px 12px;border-radius:7px;transition:all .35s}
.step.active{color:var(--green);background:rgba(0,232,122,.05)}
.step.done{color:var(--soft)}
.sdot{width:6px;height:6px;border-radius:50%;background:var(--muted);flex-shrink:0;transition:all .35s}
.step.active .sdot{background:var(--green);box-shadow:0 0 9px var(--green)}
.step.done .sdot{background:var(--green)}

.results{animation:fadeU .5s ease both}
.rh{display:flex;align-items:center;justify-content:space-between;margin-bottom:28px;flex-wrap:wrap;gap:12px}
.rtitle{font-family:var(--font-display);font-size:24px;font-weight:800}
.rtitle em{color:var(--green);font-style:normal}
.rbtnrow{display:flex;gap:8px;flex-wrap:wrap}
.ibtn{padding:8px 16px;border-radius:7px;border:1px solid var(--b1);background:var(--s1);
  color:var(--soft);font-family:var(--font-mono);font-size:11px;cursor:pointer;transition:all .2s}
.ibtn:hover{border-color:var(--purple);color:var(--purple)}
.ibtn.active{border-color:var(--purple);color:var(--purple);background:rgba(157,125,255,.08)}

.scores-wrap{background:var(--s1);border:1px solid var(--b1);border-radius:18px;padding:28px;margin-bottom:22px}
.score-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}
.sc{background:var(--bg);border:1px solid var(--b1);border-radius:11px;padding:16px;
  display:flex;flex-direction:column;gap:10px}
.sc-lbl{font-size:9px;color:var(--muted);letter-spacing:1.5px;text-transform:uppercase}
.sc-val{font-family:var(--font-display);font-size:26px;font-weight:800}
.sc-sub{font-size:10px;color:var(--muted)}
.bar-bg{height:3px;background:var(--b2);border-radius:2px;overflow:hidden}
.bar-fill{height:100%;border-radius:2px;transition:width 1.2s cubic-bezier(.16,1,.3,1)}

.grid2{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-bottom:20px}
.card{background:var(--s1);border:1px solid var(--b1);border-radius:16px;padding:24px;transition:border-color .2s}
.card:hover{border-color:var(--b2)}
.card-h{display:flex;align-items:center;gap:10px;margin-bottom:16px}
.icon{width:34px;height:34px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0}
.card-t{font-family:var(--font-display);font-size:14px;font-weight:700}
.card-sub{font-size:10px;color:var(--muted);margin-left:auto;letter-spacing:1px}

.blist{list-style:none;display:flex;flex-direction:column;gap:9px}
.blist li{font-size:12px;line-height:1.7;color:var(--soft);padding-left:18px;position:relative}
.blist li::before{content:'→';position:absolute;left:0;font-size:11px}
.blist li .tag-pill{font-size:9px;font-weight:600;letter-spacing:1px;padding:1px 6px;
  border-radius:3px;margin-right:6px;display:inline-block}

.fullcard{background:var(--s1);border:1px solid var(--b1);border-radius:16px;padding:24px;margin-bottom:20px}
.fullcard .card-h{margin-bottom:20px}

.narrative{font-size:13px;line-height:1.9;color:var(--soft);white-space:pre-line}

.comp-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.comp{background:var(--bg);border:1px solid var(--b1);border-radius:9px;padding:13px 15px;transition:all .2s}
.comp:hover{border-color:var(--purple)}
.comp-name{font-family:var(--font-display);font-size:12px;font-weight:700;color:var(--purple);margin-bottom:5px}
.comp-desc{font-size:11px;color:var(--muted);line-height:1.55}

.matrix-wrap{overflow-x:auto}
.matrix-table{width:100%;border-collapse:collapse;font-size:12px}
.matrix-table th{font-size:10px;color:var(--muted);letter-spacing:1px;text-transform:uppercase;
  padding:8px 12px;text-align:left;border-bottom:1px solid var(--b1)}
.matrix-table td{padding:10px 12px;border-bottom:1px solid var(--b1);color:var(--soft);vertical-align:middle}
.matrix-table tr:last-child td{border-bottom:none}
.matrix-table .feature-col{color:var(--text);font-size:11px;font-weight:500;width:160px}
.score-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:4px}
.score-dots{display:flex;gap:2px}
.score-dot-f{width:7px;height:7px;border-radius:50%}

.gap-list{display:flex;flex-direction:column;gap:10px}
.gap-item{display:flex;gap:12px;align-items:flex-start;padding:13px;
  background:var(--bg);border-radius:9px;border:1px solid var(--b1)}
.gap-n{font-family:var(--font-display);font-size:11px;font-weight:700;color:var(--orange);
  background:rgba(255,107,43,.1);border-radius:4px;padding:2px 7px;flex-shrink:0;margin-top:1px}
.gap-t{font-size:12px;color:var(--soft);line-height:1.7}

.rec-list{display:flex;flex-direction:column;gap:10px}
.rec{padding:14px 16px;background:var(--bg);border-radius:9px;border-left:2px solid var(--purple);
  font-size:12px;color:var(--soft);line-height:1.7}
.rec .tag-pill{background:rgba(157,125,255,.12);color:var(--purple)}

.pattern-list{display:flex;flex-direction:column;gap:12px}
.pattern{padding:16px;background:var(--bg);border-radius:9px;border:1px solid var(--b2);
  display:flex;gap:14px;align-items:flex-start}
.pattern-icon{font-size:18px;flex-shrink:0;margin-top:1px}
.pattern-t{font-size:12px;color:var(--soft);line-height:1.7}

.risk-list{display:flex;flex-direction:column;gap:10px}
.risk{display:flex;gap:12px;align-items:flex-start;padding:13px;
  background:var(--bg);border-radius:9px;border:1px solid var(--b1)}
.risk-badge{font-size:9px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;
  padding:3px 8px;border-radius:4px;flex-shrink:0;margin-top:1px}
.risk-badge.HIGH{background:rgba(255,61,90,.12);color:var(--red)}
.risk-badge.MEDIUM{background:rgba(255,107,43,.12);color:var(--orange)}
.risk-badge.LOW{background:rgba(56,182,255,.1);color:var(--blue)}
.risk-t{font-size:12px;color:var(--soft);line-height:1.7}

.raw-wrap{background:var(--s1);border:1px solid var(--b1);border-radius:16px;overflow:hidden;margin-bottom:20px}
.raw-hdr{padding:14px 22px;border-bottom:1px solid var(--b1)}
.raw-body{padding:22px;font-size:11px;line-height:1.9;color:var(--soft);
  white-space:pre-wrap;max-height:420px;overflow-y:auto}
.raw-body::-webkit-scrollbar{width:3px}
.raw-body::-webkit-scrollbar-thumb{background:var(--b2);border-radius:2px}

.err{background:rgba(255,61,90,.07);border:1px solid rgba(255,61,90,.25);
  border-radius:12px;padding:18px;color:var(--red);font-size:12px;line-height:1.6;
  margin-bottom:16px;animation:fadeU .3s ease both}

.new-btn{width:100%;padding:14px;border-radius:11px;border:1px solid var(--b1);
  background:transparent;color:var(--muted);font-family:var(--font-mono);font-size:13px;
  cursor:pointer;transition:all .2s;margin-top:8px}
.new-btn:hover{border-color:var(--green);color:var(--green)}

.meta-bar{display:flex;gap:16px;flex-wrap:wrap;margin-bottom:22px}
.meta-chip{font-size:10px;color:var(--muted);background:var(--s1);
  border:1px solid var(--b1);border-radius:5px;padding:5px 10px;
  display:flex;align-items:center;gap:5px}
.meta-chip span{color:var(--soft)}

@keyframes fadeD{from{opacity:0;transform:translateY(-14px)}to{opacity:1;transform:none}}
@keyframes fadeU{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes blink{0%,100%{opacity:1}50%{opacity:.3}}

@media(max-width:820px){
  .hdr{flex-direction:column;gap:18px}
  .grid2{grid-template-columns:1fr}
  .score-grid{grid-template-columns:repeat(3,1fr)}
  .comp-grid{grid-template-columns:repeat(2,1fr)}
  .row{flex-direction:column}
  .stat-row{align-self:stretch}
}
@media(max-width:480px){
  .score-grid{grid-template-columns:repeat(2,1fr)}
  .comp-grid{grid-template-columns:1fr}
}
`;

const FOCUS = ["Market Position", "Product Features", "Pricing Strategy", "Target Audience", "Tech Stack", "Growth Tactics", "Funding & Investors", "Team & Culture", "Regulatory Risks", "Global Expansion"];
const LOAD_STEPS = ["Initializing intelligence scan...", "Mapping competitive landscape...", "Identifying key market players...", "Extracting positioning patterns...", "Analyzing market gaps & moats...", "Synthesizing strategic insights...", "Compiling intelligence report..."];
const SCORE_LABELS = { market: "Market Position", opportunity: "Opportunity", threat: "Threat Level", moat: "Moat Strength", timing: "Market Timing" };
const SCORE_COLORS = { market: "var(--green)", opportunity: "var(--orange)", threat: "var(--red)", moat: "var(--purple)", timing: "var(--blue)" };

function tagLabel(str) {
  const m = str.match(/^\[(.*?)\]\s*(.*)/);
  return m ? { label: m[1], text: m[2] } : { label: null, text: str };
}

function TagPill({ label, color }) {
  return <span className="tag-pill" style={{ background: `${color}18`, color }}>{label}</span>;
}

function ScoreCard({ k, v }) {
  const color = SCORE_COLORS[k];
  const desc = k === "threat" ? (v > 70 ? "High Risk" : v > 40 ? "Moderate" : "Low Risk") :
    v > 75 ? "Excellent" : v > 55 ? "Good" : "Developing";
  return (
    <div className="sc">
      <div className="sc-lbl">{SCORE_LABELS[k]}</div>
      <div className="sc-val" style={{ color }}>{v}</div>
      <div className="sc-sub">{desc}</div>
      <div className="bar-bg"><div className="bar-fill" style={{ width: `${v}%`, background: color }} /></div>
    </div>
  );
}

function MatrixTable({ matrix, company }) {
  if (!matrix.length) return null;
  const competitors = matrix[0]?.entries?.map(e => e.name).filter(n => n !== company) || [];
  return (
    <div className="matrix-wrap">
      <table className="matrix-table">
        <thead>
          <tr>
            <th>Dimension</th>
            <th style={{ color: "var(--green)" }}>{company}</th>
            {competitors.map(c => <th key={c}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {matrix.map(({ feature, entries }) => (
            <tr key={feature}>
              <td className="feature-col">{feature}</td>
              {entries.map(({ name, score }) => {
                const isUs = name === company;
                const color = isUs ? "var(--green)" : score >= 7 ? "var(--red)" : score >= 5 ? "var(--orange)" : "var(--muted)";
                return (
                  <td key={name}>
                    <div className="score-pill">
                      <div className="score-dots">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => (
                          <div key={i} className="score-dot-f" style={{ background: i <= score ? color : "var(--b2)", opacity: i <= score ? 1 : 0.4 }} />
                        ))}
                      </div>
                      <span style={{ color, fontSize: 11, marginLeft: 4 }}>{score}</span>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function App() {
  const [company, setCompany] = useState("");
  const [industry, setIndustry] = useState("");
  const [focus, setFocus] = useState([]);
  const [depth, setDepth] = useState("standard");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [report, setReport] = useState(null);
  const [err, setErr] = useState("");
  const [raw, setRaw] = useState(false);
  const [count, setCount] = useState(0);
  const [serverStatus, setServerStatus] = useState("checking");
  const [meta, setMeta] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    fetch(`${BACKEND_URL}/health`)
      .then(r => r.json())
      .then(d => setServerStatus(d.status === "ok" && d.keyLoaded ? "online" : "offline"))
      .catch(() => setServerStatus("offline"));
  }, []);

  useEffect(() => {
    if (loading) {
      let s = 0;
      timer.current = setInterval(() => { s++; if (s < LOAD_STEPS.length) setStep(s); else clearInterval(timer.current); }, 1700);
    } else { clearInterval(timer.current); setStep(0); }
    return () => clearInterval(timer.current);
  }, [loading]);

  const toggleFocus = f => setFocus(p => p.includes(f) ? p.filter(x => x !== f) : [...p, f]);

  const analyze = async () => {
    if (!company.trim() || serverStatus !== "online") return;

    setErr("");
    setLoading(true);
    setReport(null);
    setMeta(null);

    const t0 = Date.now();

    console.log("🎯 Sending focus areas:", focus); // Debug log

    try {
      const res = await fetch(`${BACKEND_URL}/api/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: company.trim(),
          industry: industry.trim(),
          focusAreas: focus,
          researchDepth: depth
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Server error");

      console.log("✅ Analysis complete. Focus applied:", data.focusAreasApplied); // Debug log

      setReport(parseReport(data.result));
      setMeta({ elapsed: ((Date.now() - t0) / 1000).toFixed(1), tokens: data.tokensUsed, model: data.model, requestId: data.requestId });
      setCount(c => c + 1);
    } catch (e) {
      setErr(`Error: ${e.message}`);
      console.error("❌ Analysis error:", e); // Debug log
    } finally {
      setLoading(false);
    }
  };

  const exportTxt = () => {
    if (!report) return;
    const blob = new Blob([`COMPETITOR INTELLIGENCE REPORT\n${"=".repeat(60)}\nCompany: ${company}\nIndustry: ${industry || "N/A"}\nGenerated: ${new Date().toLocaleString()}\n\n${report.raw}`], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${company.replace(/\s+/g, "-")}-CIA-report.txt`;
    a.click();
  };

  const srvLabel = { checking: "Checking server...", online: "Backend secured — API key protected", offline: "Backend offline — run: cd backend && npm start" };
  const srvColor = { checking: "var(--muted)", online: "var(--green)", offline: "var(--red)" };

  return (
    <>
      <style>{CSS}</style>
      <div className="grain" /><div className="grid-bg" />
      <div className="app">

        <header className="hdr">
          <div className="hdr-l">
            <div className="badge"><span className="badge-dot" />ARIA Intelligence Agent v2.0</div>
            <h1 className="ttl">Competitor<br /><em>Intelligence</em></h1>
            <p className="sub">Deep AI-powered competitive analysis. Pattern extraction, market gaps, strategic signals — all in one report.</p>
          </div>
          <div className="hdr-r">
            <div className="stat-row">
              <div className="stat"><div className="stat-n">{count}</div><div className="stat-l">Reports</div></div>
              <div className="stat"><div className="stat-n">6+</div><div className="stat-l">Competitors</div></div>
              <div className="stat"><div className="stat-n">5</div><div className="stat-l">Dimensions</div></div>
            </div>
          </div>
        </header>

        <div className="srv">
          <div className={`srv-dot ${serverStatus}`} />
          <span style={{ color: srvColor[serverStatus] }}>{srvLabel[serverStatus]}</span>
        </div>

        {!report && !loading && (
          <div className="inp-box">
            <div className="sec-lbl">Target Configuration</div>
            <div className="row">
              <div className="iw">
                <label>Company / Startup Name *</label>
                <input className="inp" placeholder="e.g. Zepto, Sarvam AI, Razorpay, Krutrim..." value={company} onChange={e => setCompany(e.target.value)} onKeyDown={e => e.key === "Enter" && analyze()} />
              </div>
              <div className="iw">
                <label>Industry / Sector (optional)</label>
                <input className="inp" placeholder="e.g. Quick Commerce, Generative AI, Fintech..." value={industry} onChange={e => setIndustry(e.target.value)} />
              </div>
            </div>

            <div className="sec-lbl" style={{ marginBottom: 10 }}>Research Depth</div>
            <div className="depth-row">
              <button className={`depth-btn ${depth === "standard" ? "active" : ""}`} onClick={() => setDepth("standard")}>⚡ Standard — Fast & Focused (~10s)</button>
              <button className={`depth-btn ${depth === "deep" ? "active" : ""}`} onClick={() => setDepth("deep")}>🔬 Deep — Comprehensive Analysis (~20s)</button>
            </div>

            <div className="sec-lbl" style={{ marginBottom: 10 }}>Focus Areas (Optional)</div>
            <div className="tags">
              {FOCUS.map(f => <button key={f} className={`tag ${focus.includes(f) ? "on" : ""}`} onClick={() => toggleFocus(f)}>{f}</button>)}
            </div>

            {err && <div className="err">{err}</div>}
            <button className={`run-btn ${serverStatus !== "online" ? "offline" : ""}`} onClick={analyze} disabled={!company.trim() || serverStatus !== "online"}>
              {serverStatus === "offline" ? "⚠ Start backend server first" : serverStatus === "checking" ? "Connecting..." : "⚡ Run Intelligence Analysis"}
            </button>
          </div>
        )}

        {loading && (
          <div className="loading">
            <div className="orb" />
            <p style={{ fontFamily: "var(--font-display)", fontSize: 20, fontWeight: 800, marginBottom: 6 }}>Analyzing {company}</p>
            <p style={{ color: "var(--muted)", fontSize: 11 }}>{depth === "deep" ? "Deep analysis — ~20 seconds" : "~10 seconds"}</p>
            <div className="steps">
              {LOAD_STEPS.map((s, i) => (
                <div key={i} className={`step ${i === step ? "active" : i < step ? "done" : ""}`}>
                  <div className="sdot" />{s}
                </div>
              ))}
            </div>
          </div>
        )}

        {report && (
          <div className="results">
            <div className="rh">
              <div className="rtitle">Report: <em>{company}</em></div>
              <div className="rbtnrow">
                <button className="ibtn" onClick={exportTxt}>↓ Export .txt</button>
                <button className={`ibtn ${raw ? "active" : ""}`} onClick={() => setRaw(!raw)}>{"</>"} Raw</button>
                <button className="ibtn" onClick={() => { setReport(null); setErr(""); }}>+ New</button>
              </div>
            </div>

            {meta && (
              <div className="meta-bar">
                <div className="meta-chip">⏱ <span>{meta.elapsed}s</span></div>
                {meta.tokens && <div className="meta-chip">🔢 <span>{meta.tokens} tokens</span></div>}
                {meta.requestId && <div className="meta-chip">🆔 <span>{meta.requestId}</span></div>}
                <div className="meta-chip">🔒 <span>Secure proxy</span></div>
              </div>
            )}

            <div className="scores-wrap">
              <div className="sec-lbl" style={{ marginBottom: 16 }}>Intelligence Scores</div>
              <div className="score-grid">
                {Object.entries(report.scores).map(([k, v]) => <ScoreCard key={k} k={k} v={v} />)}
              </div>
            </div>

            {report.summary && (
              <div className="fullcard">
                <div className="card-h">
                  <div className="icon" style={{ background: "rgba(0,232,122,.1)" }}>📡</div>
                  <div className="card-t">Executive Summary</div>
                </div>
                <p className="narrative">{report.summary}</p>
              </div>
            )}

            {report.marketNarrative && (
              <div className="fullcard">
                <div className="card-h">
                  <div className="icon" style={{ background: "rgba(56,182,255,.1)" }}>🌐</div>
                  <div className="card-t">Market Landscape</div>
                </div>
                <p className="narrative">{report.marketNarrative}</p>
              </div>
            )}

            <div className="grid2">
              <div className="card">
                <div className="card-h">
                  <div className="icon" style={{ background: "rgba(0,232,122,.1)" }}>↑</div>
                  <div className="card-t">Strengths</div>
                  <div className="card-sub">{report.strengths.length} signals</div>
                </div>
                <ul className="blist">
                  {report.strengths.map((s, i) => {
                    const { label, text } = tagLabel(s);
                    return <li key={i}>{label && <TagPill label={label} color="var(--green)" />}{text}</li>;
                  })}
                </ul>
              </div>
              <div className="card">
                <div className="card-h">
                  <div className="icon" style={{ background: "rgba(255,61,90,.1)" }}>↓</div>
                  <div className="card-t">Weaknesses</div>
                  <div className="card-sub">{report.weaknesses.length} signals</div>
                </div>
                <ul className="blist">
                  {report.weaknesses.map((w, i) => {
                    const { label, text } = tagLabel(w);
                    return <li key={i} style={{ "--accent": "var(--red)" }}>{label && <TagPill label={label} color="var(--red)" />}{text}</li>;
                  })}
                </ul>
              </div>
            </div>

            {report.competitors.length > 0 && (
              <div className="fullcard">
                <div className="card-h">
                  <div className="icon" style={{ background: "rgba(157,125,255,.1)" }}>⚔</div>
                  <div className="card-t">Key Competitors</div>
                  <div className="card-sub">{report.competitors.length} identified</div>
                </div>
                <div className="comp-grid">
                  {report.competitors.map((c, i) => (
                    <div key={i} className="comp">
                      <div className="comp-name">{c.name}</div>
                      <div className="comp-desc">{c.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {report.matrix.length > 0 && (
              <div className="fullcard">
                <div className="card-h">
                  <div className="icon" style={{ background: "rgba(56,182,255,.1)" }}>◫</div>
                  <div className="card-t">Competitive Matrix</div>
                  <div className="card-sub">1–10 scores</div>
                </div>
                <MatrixTable matrix={report.matrix} company={company} />
              </div>
            )}

            {report.gaps.length > 0 && (
              <div className="fullcard">
                <div className="card-h">
                  <div className="icon" style={{ background: "rgba(255,107,43,.1)" }}>◎</div>
                  <div className="card-t">Market Gaps & Opportunities</div>
                  <div className="card-sub">{report.gaps.length} found</div>
                </div>
                <div className="gap-list">
                  {report.gaps.map((g, i) => {
                    const { label, text } = tagLabel(g);
                    return (
                      <div key={i} className="gap-item">
                        <div className="gap-n">{label || `0${i + 1}`}</div>
                        <div className="gap-t">{text || g}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {report.recommendations.length > 0 && (
              <div className="fullcard">
                <div className="card-h">
                  <div className="icon" style={{ background: "rgba(157,125,255,.1)" }}>✦</div>
                  <div className="card-t">Strategic Recommendations</div>
                  <div className="card-sub">timeline-based</div>
                </div>
                <div className="rec-list">
                  {report.recommendations.map((r, i) => {
                    const { label, text } = tagLabel(r);
                    return (
                      <div key={i} className="rec">
                        {label && <TagPill label={label} color="var(--purple)" />}
                        {text || r}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {report.patterns.length > 0 && (
              <div className="fullcard">
                <div className="card-h">
                  <div className="icon" style={{ background: "rgba(56,182,255,.1)" }}>🧠</div>
                  <div className="card-t">Underlying Market Patterns</div>
                  <div className="card-sub">non-obvious signals</div>
                </div>
                <div className="pattern-list">
                  {report.patterns.map((p, i) => {
                    const { label, text } = tagLabel(p);
                    return (
                      <div key={i} className="pattern">
                        <div className="pattern-icon">◈</div>
                        <div className="pattern-t">{label && <TagPill label={label} color="var(--blue)" />}{text || p}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {report.risks.length > 0 && (
              <div className="fullcard">
                <div className="card-h">
                  <div className="icon" style={{ background: "rgba(255,61,90,.1)" }}>⚠</div>
                  <div className="card-t">Risk Assessment</div>
                </div>
                <div className="risk-list">
                  {report.risks.map((r, i) => (
                    <div key={i} className="risk">
                      <div className={`risk-badge ${r.level}`}>{r.level}</div>
                      <div className="risk-t">{r.text}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {raw && (
              <div className="raw-wrap">
                <div className="raw-hdr"><span style={{ fontSize: 10, color: "var(--muted)", letterSpacing: 2 }}>RAW AGENT OUTPUT</span></div>
                <div className="raw-body">{report.raw}</div>
              </div>
            )}  

            <button className="new-btn" onClick={() => { 
              setReport(null); 
              setErr(""); 
              setMeta(null);
              setCompany("");
              setIndustry("");
              setFocus([]);
              setDepth("standard");
            }}>+ Run New Analysis</button>
          </div>
        )}
      </div>
    </>
  );
}