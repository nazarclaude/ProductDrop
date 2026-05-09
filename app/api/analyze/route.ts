import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { analyzeProduct } from "@/lib/claude";
import { computeScore } from "@/lib/scoring";
import { scrapeProductUrl } from "@/lib/url-scraper";
import type { AnalysisReport } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const ALLOWED_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
] as const;
type MediaType = (typeof ALLOWED_MEDIA_TYPES)[number];

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

const RequestSchema = z
  .object({
    image: z
      .object({
        base64: z.string().min(1),
        media_type: z.enum(ALLOWED_MEDIA_TYPES),
      })
      .nullable()
      .optional(),
    url: z
      .string()
      .url()
      .max(2048)
      .nullable()
      .optional(),
    description: z.string().max(2000).nullable().optional(),
  })
  .refine(
    (data) =>
      Boolean(data.image) || Boolean(data.url) || Boolean(data.description),
    {
      message: "Provide at least one of: image, url, or description",
    },
  );

export async function POST(req: NextRequest): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 },
    );
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { image, url, description } = parsed.data;

  if (image) {
    const approxBytes = (image.base64.length * 3) / 4;
    if (approxBytes > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        { error: "Image exceeds 5MB limit" },
        { status: 413 },
      );
    }
  }

  let scraped: Awaited<ReturnType<typeof scrapeProductUrl>> | null = null;
  if (url) {
    try {
      scraped = await scrapeProductUrl(url);
    } catch (err) {
      scraped = null;
      console.warn(
        `URL scrape failed for ${url}:`,
        (err as Error).message,
      );
    }
  }

  const fallbackImageUrl =
    !image && scraped?.og_image_url ? scraped.og_image_url : undefined;

  if (!image && !fallbackImageUrl && !description) {
    return NextResponse.json(
      {
        error:
          "Could not analyze: no image, no scrapable image from URL, and no description provided",
      },
      { status: 400 },
    );
  }

  try {
    const vision = await analyzeProduct({
      imageBase64: image?.base64,
      imageMediaType: image?.media_type as MediaType | undefined,
      imageUrl: fallbackImageUrl,
      description: description ?? undefined,
      scrapedTitle: scraped?.title ?? null,
      scrapedDescription: scraped?.description ?? null,
    });

    const scoring = computeScore(vision);

    const report: AnalysisReport = {
      vision,
      scoring,
      inputs: {
        has_image: Boolean(image) || Boolean(fallbackImageUrl),
        url: url ?? null,
        description: description ?? null,
        scraped_url_metadata: scraped,
      },
    };

    return NextResponse.json(report);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Analysis failed:", err);
    return NextResponse.json(
      { error: "Analysis failed", detail: message },
      { status: 500 },
    );
  }
}
