const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const crypto = require("crypto");

dotenv.config();

const app = express();

// ─── Security Middleware ───────────────────────────────────────────────────
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; connect-src 'self' https://api.groq.com"
  );
  next();
});

// ─── CORS ──────────────────────────────────────────────────────────────────
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(",").map((o) => o.trim())
  : ["http://localhost:3000", "http://localhost:5173"];

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
    credentials: false,
  })
);

app.use(express.json({ limit: "10kb" }));

// ─── In-Memory Rate Limiter ────────────────────────────────────────────────
const rateLimitStore = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX = 10;

function rateLimit(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress || "unknown";
  const now = Date.now();
  const entry = rateLimitStore.get(ip) || { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };

  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + RATE_LIMIT_WINDOW_MS;
  }

  entry.count++;
  rateLimitStore.set(ip, entry);

  res.setHeader("X-RateLimit-Limit", RATE_LIMIT_MAX);
  res.setHeader("X-RateLimit-Remaining", Math.max(0, RATE_LIMIT_MAX - entry.count));
  res.setHeader("X-RateLimit-Reset", Math.ceil(entry.resetAt / 1000));

  if (entry.count > RATE_LIMIT_MAX) {
    return res.status(429).json({ error: "Too many requests. Please wait a moment and try again." });
  }
  next();
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of rateLimitStore.entries()) {
    if (now > entry.resetAt + 60000) rateLimitStore.delete(ip);
  }
}, 5 * 60 * 1000);

// ─── Input Sanitizer ──────────────────────────────────────────────────────
function sanitize(str, maxLen = 200) {
  if (typeof str !== "string") return "";
  return str.replace(/[<>{}[\]\\]/g, "").trim().slice(0, maxLen);
}

const VALID_FOCUS = [
  "Market Position", "Product Features", "Pricing Strategy",
  "Target Audience", "Tech Stack", "Growth Tactics",
  "Funding & Investors", "Team & Culture", "Regulatory Risks", "Global Expansion",
];

// ─── Deep Intelligence Prompt ─────────────────────────────────────────────
function buildPrompt(company, industry, focusAreas, researchDepth) {
  const hasFocus = focusAreas && focusAreas.length > 0;
  const focusString = hasFocus ? focusAreas.join(", ") : "all dimensions";
  
  // Build focus enforcement section
  const focusEnforcement = hasFocus 
    ? `CRITICAL INSTRUCTION: The user has SPECIFICALLY selected these focus areas: ${focusString}
Your entire analysis MUST prioritize ONLY these selected dimensions. 
- If a focus area is selected, provide deep insights on that topic
- If a focus area is NOT selected, do NOT include it in your analysis
- Concentrate your insights on the selected areas only
- Example: If "Product Features" is selected but "Funding & Investors" is NOT, then focus heavily on product but skip funding details

Selected Focus Areas: ${focusString}\n`
    : `The user did not select specific focus areas, so provide balanced coverage of all dimensions.\n`;

  const depth = researchDepth === "deep" ? "extremely detailed and comprehensive" : "focused and actionable";

  return `You are ARIA (Advanced Research & Intelligence Agent), an elite competitive intelligence analyst with 20 years of experience advising top-tier VCs and startup founders. You have deep expertise in market dynamics, product strategy, and startup ecosystems.

${focusEnforcement}

Conduct a ${depth} competitive intelligence analysis for: "${company}"${industry ? ` operating in the ${industry} sector` : ""}.

Your analysis must be grounded in real-world patterns, naming actual known competitors, real market dynamics, and concrete strategic insights — not generic advice. Think like a McKinsey partner advising a Series A startup.

Return your analysis in EXACTLY this XML structure (no text outside tags):

<summary>
Write 3-4 sentences: (1) What is ${company} and what problem does it solve? (2) What is the current competitive intensity of this market? (3) What is ${company}'s biggest strategic opportunity right now? (4) What is the single most important thing they must get right?
</summary>

<market_narrative>
2-3 paragraphs analyzing the broader market context, macro trends driving or threatening this space, and where the market is heading in the next 2-3 years. Be specific about market size estimates, growth rates, and key inflection points.
</market_narrative>

<competitors>
Competitor1Name: Their core positioning, estimated market share or traction, and biggest strength | Competitor2Name: details | Competitor3Name: details | Competitor4Name: details | Competitor5Name: details | Competitor6Name: details
</competitors>

<competitive_matrix>
Feature1Name:${company}=score1,Competitor1=score2,Competitor2=score3 | Feature2Name:${company}=score1,Competitor1=score2,Competitor2=score3 | Feature3Name:${company}=score1,Competitor1=score2,Competitor2=score3 | Feature4Name:${company}=score1,Competitor1=score2,Competitor2=score3
(scores are 1-10, features should be the 4 most differentiating dimensions for this specific market)
</competitive_matrix>

<strengths>
- [MOAT] Specific defensible advantage that's hard to replicate
- [TIMING] Why now is the right time for ${company}
- [PRODUCT] Specific product or technical edge
- [GTM] Go-to-market or distribution advantage
- [TEAM/DATA] Any structural advantage in team, data, or network effects
</strengths>

<weaknesses>
- [EXECUTION] Biggest execution risk or operational gap
- [COMPETITION] Where a direct competitor clearly beats them today
- [MARKET] Market headwind or structural challenge they face
- [RESOURCE] Capital, talent, or resource constraint
</weaknesses>

<gaps>
- [UNDERSERVED SEGMENT] Specific customer segment that is poorly served by current players
- [GEOGRAPHIC] Geographic or demographic expansion opportunity with rationale
- [PRODUCT GAP] Specific feature or product category nobody owns yet
- [BUSINESS MODEL] Alternative monetization or pricing model opportunity
- [PARTNERSHIP] Strategic partnership or integration that could unlock growth
</gaps>

<recommendations>
- [IMMEDIATE - 0-3 months] Specific tactical action with expected outcome
- [SHORT TERM - 3-6 months] Strategic initiative with success metric
- [MEDIUM TERM - 6-12 months] Larger strategic bet with rationale
- [LONG TERM - 12+ months] Positioning move or moat-building initiative
</recommendations>

<pattern_signals>
- Key pattern 1: What underlying pattern in this market should ${company} deeply understand (e.g. commoditization pressure, winner-take-most dynamics, regulatory capture, etc.)
- Key pattern 2: A non-obvious insight about how successful companies in adjacent spaces have won
- Key pattern 3: A behavioral or structural pattern in customer adoption that will determine success
</pattern_signals>

<risk_factors>
- [HIGH] Most critical risk with mitigation strategy
- [MEDIUM] Significant risk with mitigation strategy
- [LOW] Manageable risk to monitor
</risk_factors>

<market_score>Numerical score 0-100 reflecting current market position strength</market_score>
<opportunity_score>Numerical score 0-100 reflecting size and accessibility of opportunity</opportunity_score>
<threat_score>Numerical score 0-100 reflecting competitive threat intensity (higher = more threatened)</threat_score>
<moat_score>Numerical score 0-100 reflecting defensibility and competitive moat strength</moat_score>
<timing_score>Numerical score 0-100 reflecting how well-timed this company is relative to market maturity</timing_score>

Be brutally honest. Avoid generic statements. Every insight must be specific to ${company} and this market. RESPECT THE FOCUS AREAS SELECTED BY THE USER.`;
}

// ─── Routes ───────────────────────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    keyLoaded: !!process.env.GROQ_API_KEY,
    timestamp: new Date().toISOString(),
    version: "2.0.1-groq",
    provider: "Groq (Free Tier)",
  });
});

app.post("/api/analyze", rateLimit, async (req, res) => {
  // Input validation
  const company = sanitize(req.body.company, 150);
  const industry = sanitize(req.body.industry, 100);
  const researchDepth = req.body.researchDepth === "deep" ? "deep" : "standard";

  const rawFocus = Array.isArray(req.body.focusAreas) ? req.body.focusAreas : [];
  const focusAreas = rawFocus
    .filter((f) => VALID_FOCUS.includes(f))
    .slice(0, 10);

  if (!company || company.length < 2) {
    return res.status(400).json({ error: "Company name must be at least 2 characters." });
  }

  if (!process.env.GROQ_API_KEY) {
    return res.status(500).json({ error: "Server misconfiguration. Contact administrator." });
  }

  const requestId = crypto.randomBytes(6).toString("hex");
  console.log(`[${requestId}] Analyzing: "${company}" | Industry: ${industry || "N/A"} | Depth: ${researchDepth} | Focus: ${focusAreas.length > 0 ? focusAreas.join(", ") : "ALL"}`);

  try {
    // ─── Call Groq API (OpenAI-compatible) ──────────────────────────────────
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        max_tokens: researchDepth === "deep" ? 3500 : 2500,
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content: "You are ARIA, an elite competitive intelligence AI. Always respond with precise, structured XML as instructed. Never add commentary outside the XML tags. Be specific, name real companies, cite realistic market figures. RESPECT USER-SELECTED FOCUS AREAS.",
          },
          { role: "user", content: buildPrompt(company, industry, focusAreas, researchDepth) },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(`[${requestId}] Groq error:`, data.error || data);
      const msg =
        response.status === 429
          ? "API rate limit hit. Please try again in a moment."
          : response.status === 401
          ? "Invalid API key. Check your GROQ_API_KEY in .env"
          : data.error?.message || "API service error.";
      return res.status(502).json({ error: msg });
    }

    const text = data.choices?.[0]?.message?.content || "";
    console.log(`[${requestId}] ✅ Success. Tokens: ${data.usage?.total_tokens || "?"}`);

    res.json({
      result: text,
      requestId,
      tokensUsed: data.usage?.completion_tokens,
      model: data.model,
      provider: "Groq (Free Tier)",
      focusAreasApplied: focusAreas.length > 0 ? focusAreas : "all",
    });
  } catch (err) {
    console.error(`[${requestId}] ❌ Error:`, err.message);
    res.status(500).json({ error: "Internal server error. Please try again." });
  }
});

// 404 handler
app.use((req, res) => res.status(404).json({ error: "Not found" }));

// Global error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  res.status(500).json({ error: "Something went wrong." });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`\n╔══════════════════════════════════════╗`);
  console.log(`║   CIA Backend v2.0.1 — Groq (FREE)  ║`);
  console.log(`╚══════════════════════════════════════╝`);
  console.log(`  🚀 Running on port ${PORT}`);
  console.log(`  🔑 Groq API Key: ${process.env.GROQ_API_KEY ? "Loaded ✓" : "MISSING ✗"}`);
  console.log(`  💰 Cost: FREE (Groq unlimited free tier)`);
  console.log(`  🎯 Focus Area Enforcement: ENABLED`);
  console.log(`  🌐 CORS: ${allowedOrigins.join(", ")}`);
  console.log(`  🛡  Rate limit: ${RATE_LIMIT_MAX} req/min per IP\n`);
});