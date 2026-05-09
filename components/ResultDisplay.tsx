"use client";

import type { AnalysisReport, Verdict, ValueCategory } from "@/lib/types";

const VERDICT_STYLES: Record<
  Verdict,
  { ring: string; text: string; glow: string; label: string; bg: string }
> = {
  green: {
    ring: "ring-emerald-400/60",
    text: "text-emerald-300",
    glow: "glow-green",
    label: "High potential winner",
    bg: "from-emerald-500/30 via-emerald-500/10 to-transparent",
  },
  yellow: {
    ring: "ring-amber-400/60",
    text: "text-amber-300",
    glow: "glow-yellow",
    label: "Average — needs a unique angle",
    bg: "from-amber-500/30 via-amber-500/10 to-transparent",
  },
  red: {
    ring: "ring-red-400/60",
    text: "text-red-300",
    glow: "glow-red",
    label: "Low potential — likely showcase trap",
    bg: "from-red-500/30 via-red-500/10 to-transparent",
  },
};

const CATEGORY_LABELS: Record<ValueCategory, string> = {
  problem_solving: "Problem Solving",
  shortcut: "The Shortcut",
  emotional: "Emotional / Manifestation",
  experience: "Experience",
  showcase_trap: "Showcase Trap",
};

const AD_LENGTH_LABELS: Record<string, string> = {
  short_form: "Short-form (TikTok / Reels)",
  long_form: "Long-form (YouTube / VSL)",
  mixed: "Mixed",
};

const AD_MODE_LABELS: Record<string, string> = {
  paid: "Paid ads",
  organic: "Organic seeding",
  static: "Static creatives",
  ugc_organic_paid_blend: "UGC + organic + paid blend",
};

function PillarBar({
  label,
  score,
  max,
  raw,
  color,
}: {
  label: string;
  score: number;
  max: number;
  raw: number;
  color: string;
}) {
  const pct = (raw * 100).toFixed(0);
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-sm text-white/70">{label}</span>
        <span className="text-sm font-semibold text-white">
          {score}
          <span className="text-white/40">/{max}</span>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/5">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function ResultDisplay({ report }: { report: AnalysisReport }) {
  const { vision, scoring, inputs } = report;
  const style = VERDICT_STYLES[scoring.verdict];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Hero score */}
      <div className="glass relative overflow-hidden rounded-2xl p-8">
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br opacity-60 ${style.bg}`}
        />
        <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <p className="text-xs uppercase tracking-widest text-white/50">
              Winner Score
            </p>
            <h2 className="mt-2 text-2xl font-bold text-white">
              {vision.product_name}
            </h2>
            <p className="mt-1 text-sm text-white/60">
              {vision.one_line_summary}
            </p>
            <div
              className={`mt-3 inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs ${style.text}`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {style.label}
            </div>
          </div>

          <div
            className={`relative flex h-44 w-44 shrink-0 items-center justify-center rounded-full bg-black/40 ring-4 ${style.ring} ${style.glow}`}
          >
            <div className="text-center">
              <div className={`text-6xl font-bold ${style.text}`}>
                {scoring.total}
              </div>
              <div className="text-xs uppercase tracking-widest text-white/50">
                of 100
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pillar breakdown */}
      <div className="glass rounded-2xl p-6">
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white/60">
          Pillar Breakdown
        </h3>
        <div className="space-y-4">
          <PillarBar
            label="Value (40%)"
            score={scoring.pillars.value.score}
            max={40}
            raw={scoring.pillars.value.raw * (1 - scoring.pillars.value.penalty_applied)}
            color="bg-gradient-to-r from-emerald-500 to-teal-400"
          />
          <PillarBar
            label="Financial & Market (40%)"
            score={scoring.pillars.financial.score}
            max={40}
            raw={scoring.pillars.financial.raw}
            color="bg-gradient-to-r from-indigo-500 to-violet-400"
          />
          <PillarBar
            label="Virality (20%)"
            score={scoring.pillars.virality.score}
            max={20}
            raw={scoring.pillars.virality.raw}
            color="bg-gradient-to-r from-pink-500 to-rose-400"
          />
        </div>

        {scoring.pillars.value.penalty_applied > 0 && (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            <strong>⚠ Showcase Trap detected.</strong>{" "}
            {vision.value_pillar.showcase_trap_reason ??
              "Low utility or easily replaced by a household alternative."}{" "}
            Applied −60% penalty to the Value pillar.
          </div>
        )}
      </div>

      {/* Detail grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Value Pillar">
          <Row
            label="Category"
            value={CATEGORY_LABELS[vision.value_pillar.value_category]}
          />
          <Row label="Utility (0–10)" value={vision.value_pillar.utility} />
          <Row
            label="Category fit (0–10)"
            value={vision.value_pillar.value_category_fit}
          />
          <p className="mt-3 text-sm text-white/60">
            {vision.value_pillar.rationale}
          </p>
        </Section>

        <Section title="Financial & Market">
          <Row
            label="Estimated cost"
            value={`$${vision.financial_pillar.estimated_cost_usd.toFixed(2)}`}
          />
          <Row
            label="Perceived value"
            value={`$${vision.financial_pillar.estimated_perceived_value_usd.toFixed(2)}`}
          />
          <Row
            label="Suggested sell price (3×)"
            value={`$${scoring.baseline_metrics.suggested_sell_price_usd.toFixed(2)}`}
          />
          <Row
            label="Gross margin / unit"
            value={`$${scoring.baseline_metrics.gross_margin_per_unit_usd.toFixed(2)}`}
          />
          <Row
            label="Required ROAS"
            value={`${scoring.baseline_metrics.breakeven_roas.toFixed(1)}×`}
          />
          <Row
            label="Niche strength (0–10)"
            value={vision.financial_pillar.niche_strength}
          />
          <Row
            label="Saturation (10 = untapped)"
            value={vision.financial_pillar.saturation}
          />
          <p className="mt-3 text-sm text-white/60">
            {vision.financial_pillar.rationale}
          </p>
        </Section>

        <Section title="Virality">
          <Row
            label="Wow factor (0–10)"
            value={vision.virality_pillar.wow_factor}
          />
          <Row
            label="Scroll-stop (0–10)"
            value={vision.virality_pillar.scroll_stop}
          />
          <p className="mt-3 text-sm text-white/60">
            {vision.virality_pillar.rationale}
          </p>
        </Section>

        <Section title="Target & Platform">
          <Row label="Age range" value={vision.target_demographic.age_range} />
          <Row
            label="Gender skew"
            value={vision.target_demographic.gender_skew}
          />
          <Row
            label="Interests"
            value={vision.target_demographic.interests.join(", ")}
          />
          <Row label="Best platform" value={vision.best_platform.primary} />
          {vision.best_platform.secondary && (
            <Row label="Secondary" value={vision.best_platform.secondary} />
          )}
          <p className="mt-3 text-sm text-white/60">
            {vision.best_platform.reasoning}
          </p>
        </Section>
      </div>

      {/* Ad strategy */}
      <Section title="Ad Strategy">
        <Row
          label="Format"
          value={
            AD_LENGTH_LABELS[vision.ad_strategy.length] ??
            vision.ad_strategy.length
          }
        />
        <Row
          label="Mode"
          value={
            AD_MODE_LABELS[vision.ad_strategy.mode] ?? vision.ad_strategy.mode
          }
        />
        <Row label="Angle" value={vision.ad_strategy.angle} />
        <div className="mt-4">
          <p className="mb-2 text-xs uppercase tracking-wider text-white/50">
            Hook examples
          </p>
          <ul className="space-y-2">
            {vision.ad_strategy.hook_examples.map((hook, i) => (
              <li
                key={i}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white/80"
              >
                <span className="mr-2 text-white/40">{i + 1}.</span>
                {hook}
              </li>
            ))}
          </ul>
        </div>
      </Section>

      {inputs.scraped_url_metadata && (
        <Section title="Scraped Listing Metadata">
          {inputs.scraped_url_metadata.title && (
            <Row label="Title" value={inputs.scraped_url_metadata.title} />
          )}
          {inputs.scraped_url_metadata.description && (
            <p className="mt-2 text-sm text-white/60">
              {inputs.scraped_url_metadata.description}
            </p>
          )}
        </Section>
      )}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="glass rounded-2xl p-6">
      <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white/60">
        {title}
      </h3>
      <div className="space-y-1.5">{children}</div>
    </div>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm">
      <span className="text-white/50">{label}</span>
      <span className="text-right font-medium text-white">{value}</span>
    </div>
  );
}
