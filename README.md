# ARIA — Competitor Intelligence Agent

AI-powered competitive analysis for startups. Built with React + Express + Claude API.

---

## Project Structure

```
competitor-intelligence-agent/
├── backend/
│   ├── server.js          ← Secure Express API proxy
│   ├── package.json
│   ├── .env               ← Your API key (NEVER commit this)
│   ├── .env.example
│   └── .gitignore
└── frontend/
    ├── src/
    │   ├── App.jsx        ← Full React application
    │   └── main.jsx
    ├── index.html
    ├── vite.config.js
    ├── package.json
    ├── .env.development
    └── .gitignore
```

---

## Local Development Setup

### 1. Backend

```bash
cd backend
npm install

# Create your .env file
cp .env.example .env
# Open .env and add your Anthropic API key:
# ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxx

npm start
# ✅ Server running on http://localhost:4000
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
# ✅ App running on http://localhost:3000
```

Open http://localhost:3000 — the green status pill confirms backend is connected.

---

## Deployment (Free Tier)

### Step 1 — Deploy Backend to Railway

1. Go to https://railway.app → New Project → Deploy from GitHub
2. Select your repo → choose the `backend/` folder as root
3. Add environment variable in Railway dashboard:
   - Key: `ANTHROPIC_API_KEY`
   - Value: `sk-ant-your-key`
4. Add: `ALLOWED_ORIGINS=https://your-app.vercel.app` (fill after Step 2)
5. Copy your Railway URL: `https://your-backend.railway.app`

### Step 2 — Deploy Frontend to Vercel

1. Go to https://vercel.com → New Project → Import your GitHub repo
2. Set Root Directory to `frontend/`
3. Add environment variable:
   - Key: `VITE_BACKEND_URL`
   - Value: `https://your-backend.railway.app`
4. Deploy → copy your Vercel URL

### Step 3 — Update CORS in Railway

Go back to Railway → update `ALLOWED_ORIGINS` to your Vercel URL.

Done! Your app is live and secure. 🚀

---

## Security Features

- ✅ API key stored server-side only, never in browser
- ✅ CORS locked to specific frontend origins
- ✅ Rate limiting: 10 requests/minute per IP
- ✅ Input sanitization and validation
- ✅ Security headers (XSS, clickjacking, MIME sniffing protection)
- ✅ Payload size limit (10kb)
- ✅ .env in .gitignore — key never committed

---

## What the Report Includes

| Section | Description |
|---|---|
| Intelligence Scores | 5 dimensions: Market, Opportunity, Threat, Moat, Timing |
| Executive Summary | 4-sentence strategic overview |
| Market Landscape | Macro trends, market size, 2-3 year outlook |
| Key Competitors | 6 competitors with positioning |
| Competitive Matrix | Feature-by-feature scoring vs top competitors |
| Strengths / Weaknesses | Tagged by type (MOAT, TIMING, EXECUTION, etc.) |
| Market Gaps | 5 underserved opportunities with rationale |
| Strategic Recommendations | Timeline-based: 0-3mo, 3-6mo, 6-12mo, 12mo+ |
| Underlying Patterns | Non-obvious market signals |
| Risk Assessment | HIGH / MEDIUM / LOW risks with mitigations |

---

## Resume Bullet Points

```
• Built ARIA, an AI-powered Competitor Intelligence Agent using Claude API 
  and React/Express, generating deep competitive analysis reports with market 
  scoring, pattern extraction, and timeline-based strategic recommendations

• Engineered a secure backend proxy with rate limiting, input sanitization, 
  and CORS protection; deployed frontend on Vercel and backend on Railway

• Designed structured XML prompt pipelines achieving 10-category insight 
  extraction including competitive matrix scoring and risk assessment
```
