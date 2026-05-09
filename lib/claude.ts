import Anthropic from "@anthropic-ai/sdk";
import type { VisionAnalysis } from "./types";

const MODEL = "claude-sonnet-4-6";

const SYSTEM_PROMPT = `You are an expert dropshipping product analyst trained on the "Value-First Dropshipping Guide" framework. Your job: validate whether a given product is a viable dropshipping winner by analyzing its image, optional URL metadata, and optional description.

You evaluate every product against three pillars:

1. THE VALUE PILLAR — Does the product deliver one of these forms of value?
   - problem_solving: Solves a tangible, frustrating problem (back pain, tangled cables, dirty pet paws).
   - shortcut: Saves significant time/effort vs. the manual alternative (multi-tool gadgets, automated devices).
   - emotional: Creates emotional connection, manifestation, identity, or self-expression (jewelry with meaning, faith-based, affirmation items).
   - experience: Delivers a memorable physical or sensory experience (galaxy projectors, ambient lights, tactile fidget devices).
   - showcase_trap: APPLY THIS PENALTY when the product is purely decorative/novelty AND has a "microwave-able" household alternative. Examples: novelty kitchen gadgets that a knife/microwave/spoon already solves; one-trick decor with no functional value; trendy items with zero utility once the trend dies. If the product clearly fits problem_solving / shortcut / emotional / experience, do NOT mark it a showcase trap even if it's flashy.

2. THE FINANCIAL & MARKET PILLAR
   - estimated_cost_usd: Realistic AliExpress/CJ wholesale cost for the product (be honest — most gadgets are $2–$8).
   - estimated_perceived_value_usd: What an impulse-buying TikTok scroller would pay (anchor: the $3 cost / $25+ perceived value golden ratio).
   - perceived_value_ratio (0–10): How well it fits the $3→$25+ ratio. 10 = ratio of 8x or more; 5 = ratio of 3x; 0 = ratio under 1.5x.
   - margin_potential (0–10): Considering returns, ad costs, shipping, can a 3x markup with 2.0x ROAS sustainably profit?
   - niche_strength (0–10): Is there a passionate, identifiable, addressable niche (yoga moms, EDC carriers, anime fans, plant parents)? 10 = rabid niche with creator ecosystem.
   - saturation (0–10): 10 = untapped/early; 5 = mainstream but still works; 0 = oversaturated, every dropshipper has run it for 18 months.

3. THE VIRALITY PILLAR
   - wow_factor (0–10): Does it produce a visible "wow" or "I need that" reaction in 1.5 seconds?
   - scroll_stop (0–10): Would this stop the thumb mid-scroll on TikTok/Reels — visual transformation, satisfying motion, surprising mechanism, dramatic before/after.

OUTPUT
- You MUST respond by calling the "submit_analysis" tool exactly once with a complete, well-formed input matching its schema. Do not produce any text response — only the tool call.
- Be brutally honest. Most products are mediocre — your scores should reflect that. Reserve a 7+ for genuinely good signals.
- Apply showcase_trap aggressively when warranted; this is the #1 reason dropshippers waste ad budget.
- Recommend platform based on visual nature: physical satisfaction/transformation → TikTok; demographic/interest targeting plays → Facebook; aesthetic/aspirational → Pinterest/Instagram.
- Hook examples must be three real ad opening lines, not abstract descriptions.`;

const ANALYSIS_TOOL: Anthropic.Tool = {
  name: "submit_analysis",
  description:
    "Submit the structured Value-First dropshipping analysis for the given product. Call this exactly once with all fields populated.",
  input_schema: {
    type: "object",
    properties: {
      product_name: {
        type: "string",
        description: "Concise product name as you'd describe it to a buyer.",
      },
      one_line_summary: {
        type: "string",
        description:
          "One-line plain-English summary of the product and its core value proposition.",
      },
      value_pillar: {
        type: "object",
        properties: {
          utility: {
            type: "number",
            description: "0–10. How useful/functional is this product?",
          },
          value_category: {
            type: "string",
            enum: [
              "problem_solving",
              "shortcut",
              "emotional",
              "experience",
              "showcase_trap",
            ],
          },
          value_category_fit: {
            type: "number",
            description: "0–10. How well does it embody its assigned category?",
          },
          showcase_trap: {
            type: "boolean",
            description:
              "True only if the product is purely decorative/novelty AND has an obvious household alternative.",
          },
          showcase_trap_reason: {
            type: ["string", "null"],
            description:
              "If showcase_trap is true, the household alternative or reason. Otherwise null.",
          },
          rationale: { type: "string" },
        },
        required: [
          "utility",
          "value_category",
          "value_category_fit",
          "showcase_trap",
          "showcase_trap_reason",
          "rationale",
        ],
      },
      financial_pillar: {
        type: "object",
        properties: {
          perceived_value_ratio: { type: "number" },
          margin_potential: { type: "number" },
          niche_strength: { type: "number" },
          saturation: { type: "number" },
          estimated_cost_usd: { type: "number" },
          estimated_perceived_value_usd: { type: "number" },
          rationale: { type: "string" },
        },
        required: [
          "perceived_value_ratio",
          "margin_potential",
          "niche_strength",
          "saturation",
          "estimated_cost_usd",
          "estimated_perceived_value_usd",
          "rationale",
        ],
      },
      virality_pillar: {
        type: "object",
        properties: {
          wow_factor: { type: "number" },
          scroll_stop: { type: "number" },
          rationale: { type: "string" },
        },
        required: ["wow_factor", "scroll_stop", "rationale"],
      },
      target_demographic: {
        type: "object",
        properties: {
          age_range: { type: "string" },
          gender_skew: { type: "string" },
          interests: { type: "array", items: { type: "string" } },
        },
        required: ["age_range", "gender_skew", "interests"],
      },
      best_platform: {
        type: "object",
        properties: {
          primary: {
            type: "string",
            enum: ["TikTok", "Facebook", "Instagram", "Pinterest", "YouTube"],
          },
          secondary: {
            type: ["string", "null"],
          },
          reasoning: { type: "string" },
        },
        required: ["primary", "secondary", "reasoning"],
      },
      ad_strategy: {
        type: "object",
        properties: {
          length: {
            type: "string",
            enum: ["short_form", "long_form", "mixed"],
          },
          mode: {
            type: "string",
            enum: ["paid", "organic", "static", "ugc_organic_paid_blend"],
          },
          angle: { type: "string" },
          hook_examples: {
            type: "array",
            items: { type: "string" },
          },
        },
        required: ["length", "mode", "angle", "hook_examples"],
      },
    },
    required: [
      "product_name",
      "one_line_summary",
      "value_pillar",
      "financial_pillar",
      "virality_pillar",
      "target_demographic",
      "best_platform",
      "ad_strategy",
    ],
  },
};

interface AnalyzeArgs {
  imageBase64?: string;
  imageMediaType?: "image/jpeg" | "image/png" | "image/gif" | "image/webp";
  imageUrl?: string;
  description?: string;
  scrapedTitle?: string | null;
  scrapedDescription?: string | null;
}

function buildUserContent(
  args: AnalyzeArgs,
): Anthropic.ContentBlockParam[] {
  const blocks: Anthropic.ContentBlockParam[] = [];

  if (args.imageBase64 && args.imageMediaType) {
    blocks.push({
      type: "image",
      source: {
        type: "base64",
        media_type: args.imageMediaType,
        data: args.imageBase64,
      },
    });
  } else if (args.imageUrl) {
    blocks.push({
      type: "image",
      source: { type: "url", url: args.imageUrl },
    });
  }

  const textParts: string[] = [];
  textParts.push(
    "Analyze this product for dropshipping viability using the Value-First framework, then call the submit_analysis tool with the complete result.",
  );

  if (args.scrapedTitle || args.scrapedDescription) {
    textParts.push("\n--- LISTING METADATA (from scraped product URL) ---");
    if (args.scrapedTitle) textParts.push(`Title: ${args.scrapedTitle}`);
    if (args.scrapedDescription)
      textParts.push(`Description: ${args.scrapedDescription}`);
  }

  if (args.description) {
    textParts.push("\n--- USER-PROVIDED CONTEXT ---");
    textParts.push(args.description);
  }

  blocks.push({ type: "text", text: textParts.join("\n") });
  return blocks;
}

let _client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!_client) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error(
        "ANTHROPIC_API_KEY is not set. Add it to .env.local or your deployment environment.",
      );
    }
    _client = new Anthropic();
  }
  return _client;
}

export async function analyzeProduct(
  args: AnalyzeArgs,
): Promise<VisionAnalysis> {
  const client = getClient();

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 4096,
    system: [
      {
        type: "text",
        text: SYSTEM_PROMPT,
        cache_control: { type: "ephemeral" },
      },
    ],
    tools: [ANALYSIS_TOOL],
    tool_choice: { type: "tool", name: "submit_analysis" },
    messages: [{ role: "user", content: buildUserContent(args) }],
  });

  const toolUse = response.content.find(
    (b): b is Anthropic.ToolUseBlock => b.type === "tool_use",
  );
  if (!toolUse) {
    throw new Error("Claude did not return a tool_use block");
  }

  return toolUse.input as VisionAnalysis;
}
