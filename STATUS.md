# Wheel Strategy Analyzer

A dashboard for analyzing options chains for the wheel strategy (Sell Puts → Get Assigned → Sell Covered Calls → Repeat), with composite scoring, technical levels, and Kelly criterion sizing.

## Architecture

```
wheel-analyzer/
├── backend/
│   ├── wheel_analyzer.py        # Core analysis engine (Black-Scholes, scoring, CLI, cache)
│   ├── requirements.txt         # Python dependencies
│   └── tests/                   # pytest test suite (44 tests)
│       ├── test_bs_helpers.py   # Black-Scholes, IV solver, PoP tests
│       ├── test_scoring.py      # Kelly, score_option, safe_float tests
│       └── test_classify.py     # Expiry classification tests
├── frontend/
│   ├── app/
│   │   ├── page.tsx             # Main dashboard (watchlist, skeleton, staleness)
│   │   ├── layout.tsx           # Root layout
│   │   ├── globals.css          # Dark theme CSS with custom design tokens
│   │   └── api/analyze/
│   │       └── route.ts         # API route (rate-limited, error handling)
│   ├── components/
│   │   ├── TopCards.tsx          # IV Rank, ATM IV, Support, Resistance cards
│   │   ├── LegSwitcher.tsx      # PUT / CALL toggle
│   │   ├── DteTabs.tsx          # 1W / 2W / 1M expiry tabs
│   │   ├── RecommendedCard.tsx  # Top-scored option highlight (with PoP)
│   │   ├── OptionTable.tsx      # Options table (PoP column, earnings badge)
│   │   ├── ScatterChart.tsx     # Premium yield vs delta scatter plot
│   │   ├── Skeleton.tsx         # Loading skeleton component
│   │   ├── WheelSummary.tsx     # Cost basis, P&L, effective basis panel
│   │   └── TechnicalLevels.tsx  # Support / resistance levels display
│   ├── __tests__/               # React Testing Library tests
│   ├── types/
│   │   └── analyzer.ts          # TypeScript interfaces for all data shapes
│   ├── data/
│   │   └── demo.ts              # Demo data for initial load
│   └── public/
│       └── data.json            # Output from backend (generated at runtime)
├── Dockerfile                   # Multi-stage Docker build
├── .dockerignore
└── STATUS.md
```

## Tech Stack

- **Python 3** — Backend analysis engine
  - `yfinance` — Options chain and price data
  - `scipy` — Black-Scholes implied vol (Brent's method), normal distribution
  - `numpy` — Rolling HV calculations
- **Next.js 14** (App Router) — Frontend framework
  - **React 18** — UI components
  - **Tailwind CSS 3** — Dark-themed styling with custom design tokens
  - **TypeScript 5** — Type safety throughout frontend

## What's Done

### Backend (`wheel_analyzer.py`)
- Black-Scholes pricing and delta calculation for puts and calls
- Implied volatility solver via Brent's method with fallback to yfinance IV
- 21-day rolling historical volatility rank (HV Rank) over 1-year window
- Technical levels: swing high/low detection, 50-DMA, 200-DMA support/resistance
- Composite scoring (0–100) weighted by premium yield, delta safety, HV rank, Kelly criterion, volume
- Kelly criterion position sizing
- Options filtered by delta range (default 0.15–0.40) and ≤45 DTE
- Options grouped into 1W / 2W / 1M buckets
- Wheel summary with cost basis, unrealized P&L, effective basis
- CLI with `--cost-basis`, `--delta-min`, `--delta-max`, `--output` flags
- Handles closed-market fallback (lastPrice when bid/ask = 0)
- Probability of Profit (PoP) via Black-Scholes d2 term for each option
- Earnings date detection — flags expirations that cross earnings
- Response cache (5-minute TTL, file-based, `--no-cache` flag)

### Frontend (Next.js Dashboard)
- Live analysis: enter ticker → API route calls Python backend → displays results
- JSON file upload for offline analysis
- Auto-loads `data.json` on mount (with validation)
- Top metric cards: IV Rank, ATM IV, Support, Resistance
- PUT / CALL leg switcher with DTE bucket tabs
- Top Pick recommended card with score, yield, delta, OTM %
- Full options table with 12 columns and score bar visualization
- Wheel Summary panel with per-share and total P&L (units input)
- Technical Levels panel with distance percentages
- Dark theme with custom color tokens (accent-put green, accent-call gold)
- Input validation, error handling, abort timeout (60s)
- Multi-ticker watchlist with pill bar (localStorage persistence)
- PoP column in options table and recommended card
- Earnings date warning badges on affected expirations
- Premium yield vs delta scatter plot (Recharts)
- Loading skeleton while analysis runs
- Data staleness warning (>24h old)
- API route: Python-not-found error handling, rate limiting (5 req/min)

## How to Run

```bash
# 1. Install Python dependencies
cd backend
pip install -r requirements.txt

# 2. Install frontend dependencies
cd ../frontend
npm install

# 3. Start development server
npm run dev
# → http://localhost:3000

# 4. (Optional) Run backend CLI directly
cd ../backend
python3 wheel_analyzer.py AAPL --output ../frontend/public/data.json
python3 wheel_analyzer.py AAPL --cost-basis 170 --delta-min 0.15 --delta-max 0.40
```

## What's Next

### High Priority
- [x] Add error handling for Python not being installed / not on PATH in the API route
- [x] Add loading skeleton / spinner for the dashboard while data loads
- [x] Validate that `data.json` is not stale (show age warning if >24h old)

### Features
- [x] Multi-ticker watchlist — analyze and compare several tickers
- [ ] Historical wheel performance tracking (log trades, cumulative premium)
- [x] Probability of profit (PoP) column based on lognormal distribution
- [ ] Greeks display (gamma, theta, vega) in the options table
- [x] Earnings date warning — flag expirations that cross earnings
- [x] Chart: premium yield vs. delta scatter plot for strike selection
- [ ] Dark/light theme toggle

### Infrastructure
- [x] Add unit tests for Black-Scholes, scoring, and Kelly functions (44 tests)
- [x] Add frontend tests (React Testing Library)
- [x] ESLint / Prettier configuration
- [x] Dockerfile for one-command deployment
- [x] Rate limiting on the API route (5 req/min per IP)
- [x] Cache yfinance responses to avoid redundant fetches during same session (5-min TTL)
