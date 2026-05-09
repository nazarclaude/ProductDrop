import * as cheerio from "cheerio";

export interface ScrapedMetadata {
  title: string | null;
  description: string | null;
  og_image_url: string | null;
}

const FETCH_TIMEOUT_MS = 8000;
const MAX_BYTES = 2_000_000; // 2MB cap on HTML

export async function scrapeProductUrl(
  url: string,
): Promise<ScrapedMetadata> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Invalid URL");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http(s) URLs are supported");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  let html: string;
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; ProductDropBot/1.0; +https://productdrop.app)",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    if (!res.ok) {
      throw new Error(`URL returned HTTP ${res.status}`);
    }

    const reader = res.body?.getReader();
    if (!reader) throw new Error("No response body");

    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > MAX_BYTES) {
        await reader.cancel();
        break;
      }
      chunks.push(value);
    }
    html = new TextDecoder("utf-8", { fatal: false }).decode(
      Buffer.concat(chunks),
    );
  } finally {
    clearTimeout(timeout);
  }

  const $ = cheerio.load(html);

  const title =
    $('meta[property="og:title"]').attr("content") ??
    $('meta[name="twitter:title"]').attr("content") ??
    $("title").first().text() ??
    null;

  const description =
    $('meta[property="og:description"]').attr("content") ??
    $('meta[name="description"]').attr("content") ??
    $('meta[name="twitter:description"]').attr("content") ??
    null;

  let ogImage =
    $('meta[property="og:image"]').attr("content") ??
    $('meta[name="twitter:image"]').attr("content") ??
    null;

  if (ogImage && !/^https?:\/\//i.test(ogImage)) {
    try {
      ogImage = new URL(ogImage, parsed.origin).toString();
    } catch {
      ogImage = null;
    }
  }

  return {
    title: title?.trim() || null,
    description: description?.trim().slice(0, 600) || null,
    og_image_url: ogImage,
  };
}
