import { Bookmark, Share2, X, MapPin } from "lucide-react";

export function MinimalistText() {
  return (
    <div className="relative w-full h-screen overflow-hidden bg-neutral-900 flex flex-col">
      {/* Simulated camera background */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(160deg, #1a2a3a 0%, #0d1b2a 40%, #162030 70%, #0a1520 100%)",
        }}
      >
        {/* Subtle grid lines to suggest a real scene */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.3) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
        {/* Horizon hint */}
        <div className="absolute top-1/2 left-0 right-0 h-px bg-white/10" />
      </div>

      {/* Top bar — ultra minimal */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-14 pb-4">
        <span className="text-white/60 text-xs tracking-[0.2em] uppercase font-medium">
          LocalLens
        </span>
        <div className="h-2 w-2 rounded-full bg-white/40" />
      </div>

      {/* Crosshair — just two thin lines, dead center */}
      <div className="relative z-10 flex-1 flex items-center justify-center">
        <div className="relative w-20 h-20">
          <div className="absolute top-1/2 left-0 right-0 h-px bg-white/30" />
          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-white/30" />
          <div className="absolute inset-0 rounded-full border border-white/20" />
        </div>
      </div>

      {/* Overlay card — pure typography focus */}
      <div className="relative z-10 mx-4 mb-28">
        {/* Category tag */}
        <div className="flex items-center gap-2 mb-3">
          <div className="h-px flex-1 bg-white/20" />
          <span className="text-[10px] tracking-[0.3em] uppercase text-white/50 font-medium">
            Hawaiian Legend
          </span>
          <div className="h-px flex-1 bg-white/20" />
        </div>

        {/* Card */}
        <div
          className="rounded-2xl overflow-hidden"
          style={{
            background: "rgba(10, 12, 16, 0.92)",
            backdropFilter: "blur(20px)",
            border: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          {/* Top accent line */}
          <div className="h-px bg-white/20" />

          <div className="p-5">
            {/* Title */}
            <h2
              className="text-white font-bold leading-tight mb-3"
              style={{ fontSize: "19px", letterSpacing: "-0.01em" }}
            >
              The Legend of Waikiki's Ancient Rocks
            </h2>

            {/* Body text */}
            <p className="text-white/55 text-sm leading-relaxed mb-4">
              These weathered rocks were placed by the Menehune — Hawaii's
              mythical little people — who worked only under moonlight. Each
              stone holds a different mana, and locals still leave offerings at
              dawn for safe passage across the Pacific.
            </p>

            {/* Location */}
            <div className="flex items-center gap-1.5 mb-5">
              <MapPin size={11} className="text-white/30" />
              <span className="text-white/30 text-xs">Waikiki Beach, O'ahu</span>
            </div>

            {/* Divider */}
            <div className="h-px bg-white/8 mb-4" />

            {/* Actions — icon-only, spaced */}
            <div className="flex items-center justify-between">
              <button className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white text-black text-xs font-semibold tracking-wide hover:bg-white/90 transition-colors">
                <Bookmark size={13} />
                Save Layer
              </button>
              <div className="flex items-center gap-1">
                <button className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-white/5 transition-colors">
                  <Share2 size={15} className="text-white/40" />
                </button>
                <button className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-white/5 transition-colors">
                  <X size={15} className="text-white/40" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom tabs bar */}
      <div
        className="absolute bottom-0 left-0 right-0 h-24 flex items-start justify-around pt-3 px-8"
        style={{
          background: "rgba(0,0,0,0.85)",
          backdropFilter: "blur(12px)",
          borderTop: "1px solid rgba(255,255,255,0.06)",
        }}
      >
        <div className="flex flex-col items-center gap-1 opacity-60">
          <div className="w-5 h-5 rounded bg-white/30" />
          <span className="text-white/40 text-[10px]">Explore</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <div className="w-5 h-5 rounded bg-white/80" />
          <span className="text-white text-[10px] font-medium">Explore</span>
        </div>
        <div className="flex flex-col items-center gap-1 opacity-60">
          <div className="w-5 h-5 rounded bg-white/30" />
          <span className="text-white/40 text-[10px]">Gallery</span>
        </div>
      </div>
    </div>
  );
}
