# ProductDrop

**Winner-Vision for dropshippers.** Drop a product image, URL, or description — get an instant 1–100 winner score backed by the Value-First Dropshipping framework.

## What it does

- **Multimodal analysis** — image upload, product URL (auto-scrapes title + OG image), and free-form description.
- **Value-First scoring engine** — 40% Value, 40% Financial & Market, 20% Virality, with a −60% Showcase Trap penalty.
- **Visual verdict** — colorful score glow (Green ≥70 / Yellow 31–69 / Red ≤30).
- **Winner report** — target demographic, best platform, ad length/mode, and three concrete hook examples.
- **Tunable weights** — all scoring constants live at the top of `lib/scoring.ts` for easy iteration.

## Stack

- **Frontend**: Next.js 15 (App Router) + Tailwind CSS
- **Vision/LLM**: Claude Sonnet 4.6 (`claude-sonnet-4-6`) via the Anthropic SDK with structured outputs
- **URL scraping**: cheerio
- **Validation**: zod
- **Deployment**: Vercel

## Setup

```bash
npm install
cp .env.example .env.local
# Set ANTHROPIC_API_KEY in .env.local
npm run dev
```

Then open <http://localhost:3000>.

## How scoring works

`lib/scoring.ts` is the single source of truth. Adjust these constants to tune the engine without touching the UI or LLM logic:

```ts
SCORING_WEIGHTS         // Value 40% / Financial 40% / Virality 20%
SHOWCASE_TRAP_PENALTY   // 0.6 (60% penalty when triggered)
VERDICT_THRESHOLDS      // green ≥70, yellow ≥31, red <31
BASELINE_METRICS        // 3× markup, 2.0× required ROAS
```

Sub-scores arrive from Claude as 0–10 ratings across utility, value-category fit, perceived value ratio, margin potential, niche strength, saturation, wow factor, and scroll-stop. The pillar formula:

```
value     = clamp01((utility + category_fit) / 20) * (1 - showcase_trap_penalty)
financial = clamp01((value_ratio + margin + niche + saturation) / 40)
virality  = clamp01((wow + scroll_stop) / 20)
total     = round((value*0.4 + financial*0.4 + virality*0.2) * 100)
```

## Structure

```
app/
  api/analyze/route.ts   — POST endpoint: image + url + description → AnalysisReport
  page.tsx               — Landing page with form + result
  layout.tsx
lib/
  claude.ts              — Sonnet 4.6 vision + structured-output schema
  scoring.ts             — Tunable weights & pillar math
  url-scraper.ts         — OG/twitter metadata extraction
  types.ts               — Shared types
components/
  AnalyzerApp.tsx        — Form (image drop, URL, description)
  ResultDisplay.tsx      — Score glow + breakdown
```
