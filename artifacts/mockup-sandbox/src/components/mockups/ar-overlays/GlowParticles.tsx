import { useEffect, useState } from "react";
import { Bookmark, Share2, X, Eye, AlertTriangle, Wrench } from "lucide-react";

type OverlayType = "urban_legend" | "scary" | "hack";

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  duration: number;
  delay: number;
  driftX: number;
  driftY: number;
}

const TYPE_DATA = {
  urban_legend: {
    label: "URBAN LEGEND",
    icon: Eye,
    accentColor: "#A78BFA",
    glowColor: "rgba(167,139,250,0.5)",
    bg: "linear-gradient(145deg, #0D001A 0%, #150530 50%, #0D001A 100%)",
    particleColors: ["#A78BFA", "#7C3AED", "#C4B5FD", "#8B5CF6"],
    title: "Busby's Death Chair",
    content: "63 documented deaths. Linked to a 1702 murderer's curse. Now suspended from the ceiling of Thirsk Museum — too dangerous for anyone to sit in.",
    tags: ["#england", "#curse", "#verified"],
    scanText: "LEGEND DETECTED",
  },
  scary: {
    label: "CREEPY REPORT",
    icon: AlertTriangle,
    accentColor: "#FF3B30",
    glowColor: "rgba(255,59,48,0.5)",
    bg: "linear-gradient(145deg, #1A0505 0%, #200808 50%, #180404 100%)",
    particleColors: ["#FF3B30", "#DC2626", "#FF6B6B", "#FF4444"],
    title: "Strange Face Illusion",
    content: "Stare at a mirror in dim light for 10 minutes. You will see a monster. This is fully reproducible in lab conditions and has no scientific explanation.",
    tags: ["#mirror", "#documented", "#unexplained"],
    scanText: "ANOMALY DETECTED",
  },
  hack: {
    label: "OBJECT HACK",
    icon: Wrench,
    accentColor: "#00FF88",
    glowColor: "rgba(0,255,136,0.5)",
    bg: "linear-gradient(145deg, #001A0D 0%, #002D18 50%, #001A0D 100%)",
    particleColors: ["#00FF88", "#00D084", "#00E576", "#4AFF9E"],
    title: "Zip Tie — 23 Military Uses",
    content: "NASA secures satellite components with them. 3 chained together make a field tourniquet. The locking head is a micro-ratchet for PCB repair. None of this is in the manual.",
    tags: ["#nasa", "#military", "#fieldcraft"],
    scanText: "INTEL ACQUIRED",
  },
};

function useParticles(count: number, colors: string[]): Particle[] {
  const [particles] = useState<Particle[]>(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i,
      x: 10 + Math.random() * 80,
      y: 20 + Math.random() * 60,
      size: 2 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      duration: 2 + Math.random() * 3,
      delay: Math.random() * 4,
      driftX: (Math.random() - 0.5) * 100,
      driftY: -(30 + Math.random() * 100),
    }))
  );
  return particles;
}

export function GlowParticles() {
  const [active, setActive] = useState<OverlayType>("urban_legend");
  const [phase, setPhase] = useState<"scanning" | "revealed">("scanning");

  const d = TYPE_DATA[active];
  const IconComp = d.icon;
  const particles = useParticles(20, d.particleColors);

  useEffect(() => {
    setPhase("scanning");
    const t = setTimeout(() => setPhase("revealed"), 2000);
    return () => clearTimeout(t);
  }, [active]);

  return (
    <div className="w-full h-screen flex flex-col overflow-hidden relative" style={{ background: d.bg, transition: "background 0.8s ease" }}>
      <style>{`
        @keyframes float-up {
          0% { opacity:0; transform:translate(0,0) scale(0); }
          15% { opacity:1; transform:translate(0,0) scale(1); }
          85% { opacity:0.5; }
          100% { opacity:0; transform:translate(var(--dx),var(--dy)) scale(0.2); }
        }
        @keyframes pulse-ring {
          0%,100% { transform:scale(0.9); opacity:0.7; }
          50% { transform:scale(1.1); opacity:0.4; }
        }
        @keyframes scan-sweep {
          0% { top:0%; opacity:1; }
          90% { opacity:0.6; }
          100% { top:100%; opacity:0; }
        }
        @keyframes spin-slow { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes fade-up { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
        @keyframes glow-breathe {
          0%,100% { box-shadow: 0 0 20px var(--glow), 0 0 60px var(--glow-dim); }
          50% { box-shadow: 0 0 40px var(--glow), 0 0 100px var(--glow-dim); }
        }
        .particle { animation: float-up var(--dur) var(--delay) infinite ease-out; }
        .pulse { animation: pulse-ring 1.5s ease-in-out infinite; }
        .spin { animation: spin-slow 5s linear infinite; }
        .reveal-card { animation: fade-up 0.5s ease-out forwards; }
        .glow-card { animation: glow-breathe 2.5s ease-in-out infinite; }
        .scan-sweep { animation: scan-sweep 1.6s linear infinite; }
      `}</style>

      {/* Particles */}
      {particles.map((p) => (
        <div
          key={p.id}
          className="particle absolute rounded-full pointer-events-none"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            background: p.color,
            boxShadow: `0 0 ${p.size * 4}px ${p.color}`,
            "--dur": `${p.duration}s`,
            "--delay": `${p.delay}s`,
            "--dx": `${p.driftX}px`,
            "--dy": `${p.driftY}px`,
          } as React.CSSProperties}
        />
      ))}

      {/* Radial ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse 60% 50% at 50% 40%, ${d.accentColor}18 0%, transparent 70%)`,
          transition: "background 0.8s ease",
        }}
      />

      {/* Top HUD */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-12 pb-2">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full" style={{ background: d.accentColor, boxShadow: `0 0 8px ${d.accentColor}`, animation: "pulse-ring 1.5s infinite" }} />
          <span className="text-[10px] font-bold tracking-[2px] uppercase" style={{ color: d.accentColor + "CC" }}>
            LocalLens · LIVE
          </span>
        </div>
        <div
          className="px-2.5 py-1 rounded text-[9px] font-bold tracking-[1.5px]"
          style={{
            background: d.accentColor + "18",
            border: `1px solid ${d.accentColor}35`,
            color: d.accentColor + "CC",
          }}
        >
          {phase === "scanning" ? "SCANNING..." : d.scanText}
        </div>
      </div>

      {/* Center scanner */}
      <div className="relative z-10 flex-1 flex items-center justify-center">
        {phase === "scanning" ? (
          <div className="relative flex items-center justify-center">
            <div
              className="pulse absolute w-36 h-36 rounded-full"
              style={{ border: `2px solid ${d.accentColor}60`, boxShadow: `0 0 30px ${d.accentColor}30` }}
            />
            <div
              className="spin absolute w-24 h-24 rounded-full"
              style={{ border: `1.5px dashed ${d.accentColor}50` }}
            />
            {/* Scan sweep line */}
            <div
              className="scan-sweep absolute overflow-hidden rounded-full"
              style={{ width: 144, height: 144, left: -72, top: -72 }}
            >
              <div
                className="absolute left-0 right-0 h-0.5"
                style={{ background: `linear-gradient(90deg, transparent, ${d.accentColor}CC, transparent)` }}
              />
            </div>
            <div
              className="w-5 h-5 rounded-full"
              style={{ background: d.accentColor, boxShadow: `0 0 20px ${d.accentColor}, 0 0 40px ${d.accentColor}50` }}
            />
          </div>
        ) : (
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center"
            style={{
              background: d.accentColor + "20",
              border: `2px solid ${d.accentColor}80`,
              boxShadow: `0 0 30px ${d.accentColor}40`,
            }}
          >
            <IconComp size={22} style={{ color: d.accentColor }} />
          </div>
        )}
      </div>

      {/* Overlay card */}
      <div className="relative z-10 mx-4 mb-28">
        {phase === "revealed" && (
          <div
            className="rounded-2xl overflow-hidden glow-card reveal-card"
            style={{
              background: "rgba(8,0,16,0.97)",
              border: `1px solid ${d.accentColor}35`,
              "--glow": d.accentColor + "40",
              "--glow-dim": d.accentColor + "15",
            } as React.CSSProperties}
          >
            {/* Top glow bar */}
            <div style={{ height: 2, background: `linear-gradient(90deg, transparent, ${d.accentColor}, transparent)` }} />

            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div
                  className="flex items-center gap-2 px-3 py-1 rounded-md"
                  style={{ background: d.accentColor + "15", border: `1px solid ${d.accentColor}30` }}
                >
                  <IconComp size={11} style={{ color: d.accentColor }} />
                  <span className="text-[9px] font-bold tracking-[1.5px] uppercase" style={{ color: d.accentColor }}>
                    {d.label}
                  </span>
                </div>
                <button><X size={14} style={{ color: "#6B5A8A" }} /></button>
              </div>

              <h2
                className="font-bold leading-tight mb-2.5"
                style={{ fontSize: "17px", color: "#F0EAFF", textShadow: `0 0 20px ${d.accentColor}40` }}
              >
                {d.title}
              </h2>

              <p className="text-sm leading-relaxed mb-4" style={{ color: "#9E8FC0" }}>
                {d.content}
              </p>

              <div className="flex gap-2 mb-4 flex-wrap">
                {d.tags.map((t) => (
                  <span
                    key={t}
                    className="text-[10px] px-2.5 py-0.5 rounded"
                    style={{ color: d.accentColor + "CC", background: d.accentColor + "12", border: `1px solid ${d.accentColor}25` }}
                  >
                    {t}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold"
                  style={{ background: d.accentColor + "25", border: `1px solid ${d.accentColor}50`, color: d.accentColor }}
                >
                  <Bookmark size={14} />
                  Save Layer
                </button>
                <button
                  className="w-11 h-11 flex items-center justify-center rounded-xl"
                  style={{ background: "#1A1030", border: "1px solid #2D1B69" }}
                >
                  <Share2 size={15} style={{ color: "#6B5A8A" }} />
                </button>
              </div>
            </div>

            <div style={{ height: 2, background: d.accentColor, opacity: 0.5 }} />
          </div>
        )}

        {phase === "scanning" && (
          <div className="text-center py-4">
            <span
              className="text-[11px] font-bold tracking-[3px] uppercase"
              style={{ color: d.accentColor + "99", textShadow: `0 0 12px ${d.accentColor}` }}
            >
              SCANNING FOR ANOMALIES...
            </span>
          </div>
        )}
      </div>

      {/* Type selector / bottom nav */}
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
                style={{
                  background: active === t ? cfg.accentColor : cfg.accentColor + "30",
                  boxShadow: active === t ? `0 0 10px ${cfg.accentColor}` : "none",
                }}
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
