"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import type { AnalysisReport } from "@/lib/types";
import ResultDisplay from "./ResultDisplay";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];

interface ImageState {
  base64: string;
  media_type: "image/jpeg" | "image/png" | "image/gif" | "image/webp";
  preview: string;
  filename: string;
}

async function fileToImageState(file: File): Promise<ImageState> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new Error("Use JPG, PNG, GIF, or WebP.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image must be under 5 MB.");
  }

  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });

  return {
    base64,
    media_type: file.type as ImageState["media_type"],
    preview: URL.createObjectURL(file),
    filename: file.name,
  };
}

export default function AnalyzerApp() {
  const [image, setImage] = useState<ImageState | null>(null);
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    try {
      const state = await fileToImageState(files[0]);
      setImage((prev) => {
        if (prev?.preview) URL.revokeObjectURL(prev.preview);
        return state;
      });
    } catch (err) {
      setError((err as Error).message);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (image?.preview) URL.revokeObjectURL(image.preview);
    };
  }, [image?.preview]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedUrl = url.trim();
    const trimmedDesc = description.trim();

    if (!image && !trimmedUrl && !trimmedDesc) {
      setError("Add an image, a product URL, or a description to analyze.");
      return;
    }

    setLoading(true);
    setReport(null);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: image
            ? { base64: image.base64, media_type: image.media_type }
            : null,
          url: trimmedUrl || null,
          description: trimmedDesc || null,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Request failed (${res.status})`);
      }

      const data = (await res.json()) as AnalysisReport;
      setReport(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setImage(null);
    setUrl("");
    setDescription("");
    setReport(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="glass rounded-2xl p-6 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-[1fr,1fr]">
          <div>
            <label className="mb-2 block text-sm font-medium text-white/80">
              Product image
            </label>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                handleFiles(e.dataTransfer.files);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`relative flex h-56 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed transition ${
                dragOver
                  ? "border-emerald-400 bg-emerald-400/5"
                  : "border-white/15 bg-white/[0.02] hover:border-white/30 hover:bg-white/[0.04]"
              }`}
            >
              {image ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.preview}
                    alt="Preview"
                    className="h-full w-full rounded-xl object-contain p-2"
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setImage(null);
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="absolute right-2 top-2 rounded-md bg-black/60 px-2 py-1 text-xs text-white/80 backdrop-blur hover:bg-black/80"
                  >
                    Remove
                  </button>
                </>
              ) : (
                <div className="text-center">
                  <div className="mb-2 text-3xl">📦</div>
                  <p className="text-sm text-white/60">
                    Drop image or click to upload
                  </p>
                  <p className="mt-1 text-xs text-white/30">
                    JPG, PNG, GIF, WebP · max 5 MB
                  </p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFiles(e.target.files)}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-white/80">
                Product URL <span className="text-white/40">(optional)</span>
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://aliexpress.com/item/..."
                className="w-full rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-emerald-400/60 focus:outline-none focus:ring-1 focus:ring-emerald-400/40"
              />
              <p className="mt-1 text-xs text-white/30">
                We&apos;ll pull the listing&apos;s title, description, and main image if accessible.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-white/80">
                Description{" "}
                <span className="text-white/40">
                  (optional but helpful)
                </span>
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                maxLength={2000}
                placeholder="What does this do? Who is it for? Any unique angle or use case?"
                className="w-full resize-none rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-emerald-400/60 focus:outline-none focus:ring-1 focus:ring-emerald-400/40"
              />
              <p className="mt-1 text-xs text-white/30">
                {description.length}/2000
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-white/40"
          >
            {loading ? (
              <>
                <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-black/30 border-t-black" />
                Analyzing...
              </>
            ) : (
              "Analyze winner potential"
            )}
          </button>
          {(image || url || description || report) && !loading && (
            <button
              type="button"
              onClick={reset}
              className="rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white/70 transition hover:bg-white/10"
            >
              Reset
            </button>
          )}
        </div>
      </form>

      {loading && (
        <div className="glass animate-fade-in rounded-2xl p-6 text-center">
          <div className="space-y-2">
            <p className="text-sm text-white/70">
              Analyzing image, scoring against Value-First framework...
            </p>
            <p className="text-xs text-white/40">
              Usually takes 5–15 seconds.
            </p>
          </div>
        </div>
      )}

      {report && !loading && <ResultDisplay report={report} />}
    </div>
  );
}
