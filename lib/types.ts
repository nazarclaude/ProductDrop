export type ValueCategory =
  | "problem_solving"
  | "shortcut"
  | "emotional"
  | "experience"
  | "showcase_trap";

export type Verdict = "green" | "yellow" | "red";

export type AdLength = "short_form" | "long_form" | "mixed";
export type AdMode = "paid" | "organic" | "static" | "ugc_organic_paid_blend";

export interface VisionAnalysis {
  product_name: string;
  one_line_summary: string;
  value_pillar: {
    utility: number; // 0-10
    value_category: ValueCategory;
    value_category_fit: number; // 0-10
    showcase_trap: boolean;
    showcase_trap_reason: string | null;
    rationale: string;
  };
  financial_pillar: {
    perceived_value_ratio: number; // 0-10 — fit to $3 cost / $25+ perceived value
    margin_potential: number; // 0-10
    niche_strength: number; // 0-10
    saturation: number; // 0-10 — 10 = untapped, 0 = fully saturated
    estimated_cost_usd: number;
    estimated_perceived_value_usd: number;
    rationale: string;
  };
  virality_pillar: {
    wow_factor: number; // 0-10
    scroll_stop: number; // 0-10
    rationale: string;
  };
  target_demographic: {
    age_range: string;
    gender_skew: string;
    interests: string[];
  };
  best_platform: {
    primary: "TikTok" | "Facebook" | "Instagram" | "Pinterest" | "YouTube";
    secondary: "TikTok" | "Facebook" | "Instagram" | "Pinterest" | "YouTube" | null;
    reasoning: string;
  };
  ad_strategy: {
    length: AdLength;
    mode: AdMode;
    angle: string;
    hook_examples: string[];
  };
}

export interface ScoreBreakdown {
  total: number; // 0-100
  verdict: Verdict;
  pillars: {
    value: {
      score: number; // 0-40
      raw: number; // 0-1
      penalty_applied: number; // 0-1
    };
    financial: {
      score: number; // 0-40
      raw: number; // 0-1
    };
    virality: {
      score: number; // 0-20
      raw: number; // 0-1
    };
  };
  baseline_metrics: {
    suggested_sell_price_usd: number; // 3x markup
    breakeven_roas: number; // always 2.0
    gross_margin_per_unit_usd: number;
  };
}

export interface AnalysisReport {
  vision: VisionAnalysis;
  scoring: ScoreBreakdown;
  inputs: {
    has_image: boolean;
    url: string | null;
    description: string | null;
    scraped_url_metadata: {
      title: string | null;
      description: string | null;
      og_image_url: string | null;
    } | null;
  };
}
