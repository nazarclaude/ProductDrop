import type { ScoreBreakdown, VisionAnalysis, Verdict } from "./types";

export const SCORING_WEIGHTS = {
  value: 0.4,
  financial: 0.4,
  virality: 0.2,
} as const;

export const SHOWCASE_TRAP_PENALTY = 0.6;

export const VERDICT_THRESHOLDS = {
  green: 70,
  yellow: 31,
} as const;

export const BASELINE_METRICS = {
  markup_multiplier: 3,
  required_roas: 2.0,
} as const;

function clamp01(n: number): number {
  if (Number.isNaN(n)) return 0;
  return Math.max(0, Math.min(1, n));
}

function toVerdict(total: number): Verdict {
  if (total >= VERDICT_THRESHOLDS.green) return "green";
  if (total >= VERDICT_THRESHOLDS.yellow) return "yellow";
  return "red";
}

export function computeScore(vision: VisionAnalysis): ScoreBreakdown {
  const { value_pillar, financial_pillar, virality_pillar } = vision;

  const valueRaw = clamp01(
    (value_pillar.utility + value_pillar.value_category_fit) / 20,
  );
  const valuePenalty = value_pillar.showcase_trap ? SHOWCASE_TRAP_PENALTY : 0;
  const valueAdjusted = clamp01(valueRaw * (1 - valuePenalty));

  const financialRaw = clamp01(
    (financial_pillar.perceived_value_ratio +
      financial_pillar.margin_potential +
      financial_pillar.niche_strength +
      financial_pillar.saturation) /
      40,
  );

  const viralityRaw = clamp01(
    (virality_pillar.wow_factor + virality_pillar.scroll_stop) / 20,
  );

  const total = Math.round(
    (valueAdjusted * SCORING_WEIGHTS.value +
      financialRaw * SCORING_WEIGHTS.financial +
      viralityRaw * SCORING_WEIGHTS.virality) *
      100,
  );

  const cost = Math.max(0, financial_pillar.estimated_cost_usd);
  const sellPrice = Math.round(cost * BASELINE_METRICS.markup_multiplier * 100) / 100;
  const grossMargin = Math.round((sellPrice - cost) * 100) / 100;

  return {
    total,
    verdict: toVerdict(total),
    pillars: {
      value: {
        score: Math.round(valueAdjusted * SCORING_WEIGHTS.value * 100),
        raw: Math.round(valueRaw * 1000) / 1000,
        penalty_applied: valuePenalty,
      },
      financial: {
        score: Math.round(financialRaw * SCORING_WEIGHTS.financial * 100),
        raw: Math.round(financialRaw * 1000) / 1000,
      },
      virality: {
        score: Math.round(viralityRaw * SCORING_WEIGHTS.virality * 100),
        raw: Math.round(viralityRaw * 1000) / 1000,
      },
    },
    baseline_metrics: {
      suggested_sell_price_usd: sellPrice,
      breakeven_roas: BASELINE_METRICS.required_roas,
      gross_margin_per_unit_usd: grossMargin,
    },
  };
}
