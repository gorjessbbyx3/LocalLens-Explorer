import { useState } from "react";
import { Bookmark, Share2, X } from "lucide-react";

type OverlayType = "urban_legend" | "scary" | "hack";

const SAMPLES = {
  urban_legend: {
    label: "URBAN LEGEND",
    badge: "UL",
    confidence: 87,
    title: "Busby's Death Chair",
    content:
      "In Thirsk, England, a pub chair linked to Thomas Busby — executed for murder in 1702 — has been connected to 63 documented deaths. WWII airmen dared each other to sit in it; none survived their next mission. It now hangs from the Thirsk Museum ceiling, 5 feet off the ground, so no one can sit.",
    tags: ["#chair", "#england", "#documented"],
    accentColor: "#A78BFA",
    dimColor: "#7C3AED",
  },
  scary: {
    label: "CREEPY REPORT",
    badge: "CR",
    confidence: 93,
    title: "Strange Face Illusion",
    content:
      "Staring at your own reflection for 10+ minutes in a dimly lit room produces 'strange face illusion' — documented by University of Padova researchers. Subjects see monsters, distorted versions of themselves, or relatives' faces. The effect is fully reproducible in lab conditions and remains unexplained by visual neuroscience.",
    tags: ["#mirror", "#illusion", "#documented"],
    accentColor: "#FF3B30",
    dimColor: "#DC2626",
  },
  hack: {
    label: "OBJECT HACK",
    badge: "OH",
    confidence: 97,
    title: "Zip Tie — 23 Field Uses",
    content:
      "Military field manuals classify zip ties as critical multi-tool gear. Detach the locking head and it works as a micro-ratchet for PCB repair. Chain 3 standard ties for a 30-minute tourniquet. NASA uses industrial-grade ones to secure non-critical satellite components — lighter than bolts, rated for zero-G vibration.",
    tags: ["#nasa", "#fieldcraft", "#survival"],
    accentColor: "#00FF88",
    dimColor: "#00D084",
  },
};

export function MinimalistText() {
  const [active, setActive] = useState<OverlayType>("urban_legend");
  const d = SAMPLES[active];

  return (
    <div
      className="w-full h-screen flex flex-col overflow-hidden"
      style={{ background: "#080010", fontFamily: "'SF Mono', 'Fira Code', monospace" }}
    >
      <style>{`
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        .cursor::after { content: '_'; animation: blink 1s infinite; color: inherit; }
      `}</style>

      {/* Simulated camera — subtle grid */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(167,139,250,1) 1px, transparent 1px), linear-gradient(90deg, rgba(167,139,250,1) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </div>

      {/* Top HUD */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-12 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full" style={{ background: d.accentColor, boxShadow: `0 0 6px ${d.accentColor}` }} />
          <span className="text-[10px] tracking-[2px] uppercase" style={{ color: d.accentColor + "AA" }}>
            LocalLens · {d.badge}
          </span>
        </div>
        <div className="flex gap-1.5 items-center">
          <span className="text-[9px] tracking-[1px]" style={{ color: "#6B5A8A" }}>CONF</span>
          <span className="text-[10px] font-bold" style={{ color: d.accentColor }}>{d.confidence}%</span>
        </div>
      </div>

      {/* Scan corners — center */}
      <div className="relative z-10 flex-1 flex items-center justify-center">
        <div className="relative w-24 h-24">
          {/* 4 corners */}
          {[
            { top: 0, left: 0, borderTop: true, borderLeft: true },
            { top: 0, right: 0, borderTop: true, borderRight: true },
            { bottom: 0, left: 0, borderBottom: true, borderLeft: true },
            { bottom: 0, right: 0, borderBottom: true, borderRight: true },
          ].map((pos, i) => (
            <div
              key={i}
              className="absolute w-4 h-4"
              style={{
                ...pos,
                borderTopWidth: pos.borderTop ? "2px" : 0,
                borderLeftWidth: pos.borderLeft ? "2px" : 0,
                borderRightWidth: pos.borderRight ? "2px" : 0,
                borderBottomWidth: pos.borderBottom ? "2px" : 0,
                borderStyle: "solid",
                borderColor: d.accentColor,
              }}
            />
          ))}
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-[9px] tracking-[1.5px] cursor" style={{ color: d.accentColor + "88" }}>
              AIM
            </span>
          </div>
        </div>
      </div>

      {/* Overlay card */}
      <div className="relative z-10 mx-4 mb-28">
        <div
          className="rounded-sm overflow-hidden"
          style={{
            background: "#0D001A",
            border: `1px solid ${d.dimColor}50`,
            borderLeft: `3px solid ${d.accentColor}`,
          }}
        >
          <div className="px-4 pt-4 pb-5">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <span
                className="text-[9px] font-bold tracking-[2px] uppercase px-2 py-1 rounded-sm"
                style={{
                  color: d.accentColor,
                  background: d.accentColor + "15",
                  border: `1px solid ${d.accentColor}35`,
                }}
              >
                {d.label}
              </span>
              <button className="opacity-40 hover:opacity-70 transition-opacity">
                <X size={14} style={{ color: "#9E8FC0" }} />
              </button>
            </div>

            {/* Title */}
            <h2
              className="font-bold leading-tight mb-2"
              style={{
                fontSize: "17px",
                color: "#F0EAFF",
                fontFamily: "-apple-system, 'Helvetica Neue', sans-serif",
                letterSpacing: "-0.2px",
              }}
            >
              {d.title}
            </h2>

            {/* Rule */}
            <div className="h-px mb-3" style={{ background: d.dimColor + "40" }} />

            {/* Body */}
            <p
              className="text-sm leading-relaxed mb-3"
              style={{ color: "#9E8FC0", fontFamily: "-apple-system, 'Helvetica Neue', sans-serif", lineHeight: "1.75" }}
            >
              {d.content}
            </p>

            {/* Tags */}
            <div className="flex gap-3 mb-4 flex-wrap">
              {d.tags.map((t) => (
                <span key={t} className="text-[10px] font-semibold tracking-wide" style={{ color: d.accentColor + "99" }}>
                  {t}
                </span>
              ))}
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-sm text-[11px] font-bold tracking-[1px] uppercase"
                style={{ color: d.accentColor, background: d.accentColor + "18", border: `1px solid ${d.accentColor}35` }}
              >
                <Bookmark size={12} />
                SAVE LAYER
              </button>
              <button
                className="flex items-center justify-center w-10 h-10 rounded-sm"
                style={{ background: "#1A1030", border: "1px solid #2D1B69" }}
              >
                <Share2 size={14} style={{ color: "#6B5A8A" }} />
              </button>
            </div>
          </div>

          {/* Bottom accent */}
          <div className="h-0.5" style={{ background: d.accentColor, opacity: 0.6 }} />
        </div>
      </div>

      {/* Tab switcher — also acts as type demo control */}
      <div
        className="absolute bottom-0 left-0 right-0 h-24 flex items-start justify-around pt-3 px-6"
        style={{ background: "rgba(8,0,16,0.97)", borderTop: "1px solid #2D1B69" }}
      >
        {(["urban_legend", "scary", "hack"] as OverlayType[]).map((t) => {
          const cfg = SAMPLES[t];
          return (
            <button
              key={t}
              onClick={() => setActive(t)}
              className="flex flex-col items-center gap-1 transition-all"
              style={{ opacity: active === t ? 1 : 0.35, fontFamily: "inherit" }}
            >
              <div
                className="w-5 h-5 rounded-sm"
                style={{ background: active === t ? cfg.accentColor : cfg.accentColor + "30", boxShadow: active === t ? `0 0 8px ${cfg.accentColor}` : "none" }}
              />
              <span className="text-[9px] tracking-wide uppercase" style={{ color: active === t ? cfg.accentColor : "#6B5A8A" }}>
                {t === "urban_legend" ? "Legend" : t === "scary" ? "Creepy" : "Hack"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
