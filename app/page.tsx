import AnalyzerApp from "@/components/AnalyzerApp";

export default function Home() {
  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Winner-Vision Engine · Claude Sonnet 4.6
          </div>
          <h1 className="mt-4 bg-gradient-to-br from-white via-white to-white/40 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
            ProductDrop
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-white/60 sm:text-base">
            Drop a product image, URL, or description. Get an instant 1–100
            winner score backed by the Value-First Dropshipping framework —
            value, margins, niche fit, and scroll-stop power.
          </p>
        </header>

        <AnalyzerApp />

        <footer className="mt-16 text-center text-xs text-white/30">
          Scoring weights: Value 40% · Financial 40% · Virality 20% · Showcase
          Trap penalty −60%
        </footer>
      </div>
    </main>
  );
}
