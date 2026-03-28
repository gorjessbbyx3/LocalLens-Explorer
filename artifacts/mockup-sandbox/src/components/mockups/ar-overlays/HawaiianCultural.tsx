import { useState } from "react";
import { Bookmark, Share2, X } from "lucide-react";

type OverlayType = "urban_legend" | "scary" | "hack";

const TYPE_DATA = {
  urban_legend: {
    label: "URBAN LEGEND",
    accentColor: "#A78BFA",
    dimColor: "#7C3AED",
    bgTop: "#0D001A",
    bgBottom: "#1A0533",
    title: "Busby's Death Chair",
    content: "Thirsk Museum, England. The cursed chair of executed murderer Thomas Busby hangs suspended from the ceiling — where no one can sit. 63 connected deaths since 1702. WWII airmen who sat in it didn't return from their next mission.",
    tags: ["curse", "england", "verified"],
    eyeEmoji: "👁",
    decorIcon: (
      <svg viewBox="0 0 80 80" fill="none" className="w-full h-full">
        {/* All-seeing eye */}
        <circle cx="40" cy="40" r="38" stroke="#A78BFA" strokeWidth="1" strokeOpacity="0.3" />
        <ellipse cx="40" cy="40" rx="28" ry="16" stroke="#A78BFA" strokeWidth="1.5" strokeOpacity="0.6" />
        <circle cx="40" cy="40" r="10" fill="#A78BFA" fillOpacity="0.3" stroke="#A78BFA" strokeWidth="1.5" />
        <circle cx="40" cy="40" r="5" fill="#A78BFA" />
        {/* Lashes */}
        {[0, 30, 60, 120, 150, 180, 210, 240, 300, 330].map((a, i) => {
          const rad = (a * Math.PI) / 180;
          return (
            <line
              key={i}
              x1={40 + Math.cos(rad) * 20}
              y1={40 + Math.sin(rad) * 20}
              x2={40 + Math.cos(rad) * 36}
              y2={40 + Math.sin(rad) * 36}
              stroke="#A78BFA"
              strokeWidth="1"
              strokeOpacity="0.4"
            />
          );
        })}
      </svg>
    ),
  },
  scary: {
    label: "CREEPY REPORT",
    accentColor: "#FF3B30",
    dimColor: "#DC2626",
    bgTop: "#1A0505",
    bgBottom: "#200808",
    title: "The Elevator's Silent Descent",
    content: "OSHA data: 90% of elevator fatalities happen to maintenance workers, not passengers. Partial cable failures create slow uncontrolled descents undetectable until failure. 1-in-12 elevators in major cities operate past their inspection window.",
    tags: ["elevator", "osha", "engineering"],
    eyeEmoji: "⚠️",
    decorIcon: (
      <svg viewBox="0 0 80 80" fill="none" className="w-full h-full">
        {/* Warning triangle */}
        <polygon points="40,8 74,68 6,68" stroke="#FF3B30" strokeWidth="2" strokeOpacity="0.5" fill="#FF3B30" fillOpacity="0.08" />
        <polygon points="40,18 66,62 14,62" stroke="#FF3B30" strokeWidth="1" strokeOpacity="0.3" fill="none" />
        {/* Drip lines */}
        {[28, 35, 42, 49, 56].map((x, i) => (
          <line key={i} x1={x} y1={68} x2={x + (i % 2 === 0 ? 0 : 2)} y2={72 + i * 2} stroke="#FF3B30" strokeWidth="1.5" strokeOpacity="0.5" />
        ))}
        {/* Exclamation */}
        <rect x="37" y="30" width="6" height="22" rx="2" fill="#FF3B30" fillOpacity="0.8" />
        <circle cx="40" cy="58" r="3" fill="#FF3B30" fillOpacity="0.8" />
      </svg>
    ),
  },
  hack: {
    label: "OBJECT HACK",
    accentColor: "#00FF88",
    dimColor: "#00D084",
    bgTop: "#001A0D",
    bgBottom: "#002D18",
    title: "Zip Tie — Field Grade Intel",
    content: "NASA secures non-critical satellite components with standard zip ties — lighter than bolts, rated for zero-G vibration. The locking head detached = micro-ratchet for PCB repair. Chain 3 = 30-min tourniquet. Military field manuals classify them as critical multi-tool gear.",
    tags: ["nasa", "military", "survival"],
    eyeEmoji: "⚙",
    decorIcon: (
      <svg viewBox="0 0 80 80" fill="none" className="w-full h-full">
        {/* Gear */}
        <circle cx="40" cy="40" r="14" stroke="#00FF88" strokeWidth="2" strokeOpacity="0.7" fill="#00FF88" fillOpacity="0.08" />
        <circle cx="40" cy="40" r="6" fill="#00FF88" fillOpacity="0.5" />
        {/* Teeth */}
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => {
          const rad = (a * Math.PI) / 180;
          const x1 = 40 + Math.cos(rad) * 14;
          const y1 = 40 + Math.sin(rad) * 14;
          const x2 = 40 + Math.cos(rad) * 22;
          const y2 = 40 + Math.sin(rad) * 22;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#00FF88" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.7" />;
        })}
        {/* Circuit lines */}
        <line x1="8" y1="40" x2="22" y2="40" stroke="#00FF88" strokeWidth="1" strokeOpacity="0.4" />
        <line x1="58" y1="40" x2="72" y2="40" stroke="#00FF88" strokeWidth="1" strokeOpacity="0.4" />
        <line x1="40" y1="8" x2="40" y2="22" stroke="#00FF88" strokeWidth="1" strokeOpacity="0.4" />
        <line x1="40" y1="58" x2="40" y2="72" stroke="#00FF88" strokeWidth="1" strokeOpacity="0.4" />
        <circle cx="8" cy="40" r="3" fill="#00FF88" fillOpacity="0.5" />
        <circle cx="72" cy="40" r="3" fill="#00FF88" fillOpacity="0.5" />
        <circle cx="40" cy="8" r="3" fill="#00FF88" fillOpacity="0.5" />
        <circle cx="40" cy="72" r="3" fill="#00FF88" fillOpacity="0.5" />
      </svg>
    ),
  },
};

// Corner bracket component
function CornerBrackets({ color }: { color: string }) {
  const size = 24;
  const thick = 2.5;
  return (
    <>
      {[
        { top: 16, left: 16, style: { borderTop: `${thick}px solid ${color}`, borderLeft: `${thick}px solid ${color}` } },
        { top: 16, right: 16, style: { borderTop: `${thick}px solid ${color}`, borderRight: `${thick}px solid ${color}` } },
        { bottom: 16, left: 16, style: { borderBottom: `${thick}px solid ${color}`, borderLeft: `${thick}px solid ${color}` } },
        { bottom: 16, right: 16, style: { borderBottom: `${thick}px solid ${color}`, borderRight: `${thick}px solid ${color}` } },
      ].map((p, i) => (
        <div
          key={i}
          className="absolute pointer-events-none"
          style={{
            ...p,
            width: size,
            height: size,
            borderRadius: 2,
            ...p.style,
          }}
        />
      ))}
    </>
  );
}

export function HawaiianCultural() {
  const [active, setActive] = useState<OverlayType>("urban_legend");
  const d = TYPE_DATA[active];

  return (
    <div
      className="w-full h-screen flex flex-col overflow-hidden relative"
      style={{ background: `linear-gradient(160deg, ${d.bgTop} 0%, ${d.bgBottom} 100%)`, transition: "background 0.7s ease" }}
    >
      <style>{`
        @keyframes slow-pulse { 0%,100%{opacity:0.6} 50%{opacity:1} }
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
        @keyframes spin-slow { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes slide-up { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        .slow-pulse { animation: slow-pulse 3s ease-in-out infinite; }
        .float-anim { animation: float 4s ease-in-out infinite; }
        .spin-anim { animation: spin-slow 12s linear infinite; }
        .slide-up { animation: slide-up 0.4s ease-out forwards; }
      `}</style>

      {/* Dot grid background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle, ${d.accentColor}25 1px, transparent 1px)`,
          backgroundSize: "28px 28px",
          transition: "background-image 0.7s ease",
        }}
      />

      {/* Ambient radial glow */}
      <div
        className="absolute pointer-events-none"
        style={{
          top: "25%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 300,
          height: 300,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${d.accentColor}20 0%, transparent 70%)`,
          transition: "background 0.7s ease",
        }}
      />

      {/* Top header with illustrated badge */}
      <div className="relative z-10 px-5 pt-12 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Illustrated type icon */}
          <div
            className="w-11 h-11 rounded-xl slow-pulse"
            style={{
              background: d.accentColor + "15",
              border: `1.5px solid ${d.accentColor}40`,
              padding: 6,
              boxShadow: `0 0 20px ${d.accentColor}25`,
            }}
          >
            {d.decorIcon}
          </div>
          <div>
            <div className="text-[10px] font-black tracking-[2px] uppercase" style={{ color: d.accentColor }}>
              {d.label}
            </div>
            <div className="text-[9px] tracking-wide" style={{ color: d.accentColor + "55" }}>
              LocalLens Detection
            </div>
          </div>
        </div>
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center"
          style={{ background: d.accentColor + "20", border: `1px solid ${d.accentColor}35` }}
        >
          <span className="text-[13px]">{d.eyeEmoji}</span>
        </div>
      </div>

      {/* Viewfinder — illustrated frame */}
      <div className="relative z-10 flex-1 flex items-center justify-center">
        <div className="relative" style={{ width: 140, height: 140 }}>
          <CornerBrackets color={d.accentColor} />

          {/* Decorative SVG icon — centered */}
          <div
            className="absolute inset-0 flex items-center justify-center float-anim"
            style={{ padding: 30 }}
          >
            {d.decorIcon}
          </div>

          {/* Outer rotating ring */}
          <div
            className="absolute inset-0 rounded-full spin-anim"
            style={{
              border: `1px dashed ${d.accentColor}30`,
              margin: -20,
            }}
          />
        </div>
      </div>

      {/* Overlay card — illustrated style */}
      <div className="relative z-10 mx-4 mb-28 slide-up">
        <div
          className="overflow-hidden"
          style={{
            borderRadius: 20,
            background: "rgba(8,0,16,0.97)",
            border: `1.5px solid ${d.accentColor}30`,
            boxShadow: `0 8px 40px rgba(0,0,0,0.7), 0 0 0 1px ${d.accentColor}10 inset`,
          }}
        >
          {/* Illustrated header band */}
          <div
            className="px-5 pt-4 pb-3 flex items-center gap-3"
            style={{ borderBottom: `1px solid ${d.accentColor}18`, background: d.accentColor + "08" }}
          >
            <div className="w-8 h-8 flex-shrink-0" style={{ filter: `drop-shadow(0 0 6px ${d.accentColor})` }}>
              {d.decorIcon}
            </div>
            <div className="flex-1">
              <h2
                className="font-bold leading-tight"
                style={{ fontSize: "16px", color: "#F0EAFF", letterSpacing: "-0.2px" }}
              >
                {d.title}
              </h2>
            </div>
            <button><X size={14} style={{ color: "#6B5A8A" }} /></button>
          </div>

          <div className="px-5 pt-4 pb-5">
            {/* Content */}
            <p className="text-sm leading-relaxed mb-4" style={{ color: "#9E8FC0", lineHeight: "1.75" }}>
              {d.content}
            </p>

            {/* Illustrated tags */}
            <div className="flex gap-2 mb-4 flex-wrap">
              {d.tags.map((t) => (
                <span
                  key={t}
                  className="flex items-center gap-1 text-[10px] font-semibold px-2.5 py-1 rounded-md"
                  style={{ color: d.accentColor, background: d.accentColor + "15", border: `1px solid ${d.accentColor}30` }}
                >
                  <span style={{ opacity: 0.7 }}>◆</span> #{t}
                </span>
              ))}
            </div>

            {/* Actions */}
            <div className="flex gap-2.5">
              <button
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold"
                style={{
                  background: `linear-gradient(135deg, ${d.accentColor}30, ${d.dimColor}20)`,
                  border: `1px solid ${d.accentColor}50`,
                  color: d.accentColor,
                  boxShadow: `0 4px 20px ${d.accentColor}20`,
                }}
              >
                <Bookmark size={14} />
                Save Layer
              </button>
              <button
                className="w-11 h-11 flex items-center justify-center rounded-2xl"
                style={{ background: "#1A1030", border: "1px solid #2D1B69" }}
              >
                <Share2 size={15} style={{ color: "#6B5A8A" }} />
              </button>
            </div>
          </div>

          {/* Bottom illustrated glow bar */}
          <div style={{ height: 3, background: `linear-gradient(90deg, transparent, ${d.accentColor}, transparent)`, opacity: 0.6 }} />
        </div>
      </div>

      {/* Bottom nav */}
      <div
        className="absolute bottom-0 left-0 right-0 h-24 flex items-start justify-around pt-3 px-6"
        style={{ background: "rgba(8,0,16,0.97)", borderTop: "1px solid #2D1B69" }}
      >
        {(["urban_legend", "scary", "hack"] as OverlayType[]).map((t) => {
          const cfg = TYPE_DATA[t];
          return (
            <button
              key={t}
              onClick={() => setActive(t)}
              className="flex flex-col items-center gap-1 transition-all"
              style={{ opacity: active === t ? 1 : 0.35 }}
            >
              <div
                className="w-5 h-5 rounded-sm"
                style={{ background: active === t ? cfg.accentColor : cfg.accentColor + "30", boxShadow: active === t ? `0 0 8px ${cfg.accentColor}` : "none" }}
              />
              <span className="text-[9px] tracking-wide" style={{ color: active === t ? cfg.accentColor : "#6B5A8A" }}>
                {t === "urban_legend" ? "Legend" : t === "scary" ? "Creepy" : "Hack"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
