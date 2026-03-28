import { useEffect, useRef, useState } from "react";
import { Bookmark, Share2, X, Feather } from "lucide-react";

// Particle type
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

function useParticles(count: number): Particle[] {
  const [particles] = useState<Particle[]>(() => {
    const colors = ["#00b4b4", "#ff6b35", "#f4b942", "#e8735a", "#4ade80"];
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      x: 20 + Math.random() * 60,
      y: 30 + Math.random() * 40,
      size: 3 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      duration: 2.5 + Math.random() * 3,
      delay: Math.random() * 3,
      driftX: (Math.random() - 0.5) * 80,
      driftY: -(40 + Math.random() * 80),
    }));
  });
  return particles;
}

export function GlowParticles() {
  const [revealed, setRevealed] = useState(false);
  const [scanning, setScanning] = useState(true);
  const particles = useParticles(18);

  useEffect(() => {
    const t1 = setTimeout(() => setScanning(false), 2200);
    const t2 = setTimeout(() => setRevealed(true), 2400);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-950">
      <style>{`
        @keyframes float-up {
          0% { opacity: 0; transform: translate(0, 0) scale(0); }
          15% { opacity: 1; transform: translate(0, 0) scale(1); }
          85% { opacity: 0.6; }
          100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0.3); }
        }
        @keyframes pulse-ring {
          0% { transform: scale(0.85); opacity: 0.9; }
          50% { transform: scale(1.08); opacity: 0.5; }
          100% { transform: scale(0.85); opacity: 0.9; }
        }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes fade-slide-up {
          from { opacity: 0; transform: translateY(28px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes glow-pulse {
          0%, 100% { box-shadow: 0 0 20px rgba(0,180,180,0.4), 0 0 60px rgba(0,180,180,0.15); }
          50% { box-shadow: 0 0 35px rgba(0,180,180,0.7), 0 0 90px rgba(0,180,180,0.25); }
        }
        @keyframes scan-line {
          0% { top: 0%; }
          100% { top: 100%; }
        }
        .particle { animation: float-up var(--dur) var(--delay) infinite ease-out; }
        .pulse-ring { animation: pulse-ring 1.6s ease-in-out infinite; }
        .spin { animation: spin-slow 6s linear infinite; }
        .reveal { animation: fade-slide-up 0.5s ease-out forwards; }
        .glow-card { animation: glow-pulse 2.5s ease-in-out infinite; }
        .scan-line { animation: scan-line 1.8s linear infinite; }
      `}</style>

      {/* Camera background — dark teal gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(135deg, #030d12 0%, #041820 35%, #041218 60%, #030a10 100%)",
        }}
      >
        {/* Subtle hexagonal grid */}
        <svg className="absolute inset-0 w-full h-full opacity-5" preserveAspectRatio="xMidYMid slice">
          <defs>
            <pattern id="hex" x="0" y="0" width="40" height="46" patternUnits="userSpaceOnUse">
              <polygon points="20,2 38,12 38,34 20,44 2,34 2,12" fill="none" stroke="rgba(0,180,180,1)" strokeWidth="0.8" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hex)" />
        </svg>
      </div>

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
            boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
            "--dur": `${p.duration}s`,
            "--delay": `${p.delay}s`,
            "--dx": `${p.driftX}px`,
            "--dy": `${p.driftY}px`,
          } as React.CSSProperties}
        />
      ))}

      {/* Top HUD bar */}
      <div className="relative z-10 flex items-center justify-between px-5 pt-14">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
          <span className="text-teal-400/80 text-[10px] tracking-[0.25em] uppercase font-medium">
            LocalLens · Live
          </span>
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full" style={{ background: "rgba(0,180,180,0.12)", border: "1px solid rgba(0,180,180,0.25)" }}>
          <div className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
          <span className="text-orange-300/80 text-[10px] font-medium">Scanning</span>
        </div>
      </div>

      {/* Center scan area */}
      <div className="relative z-10 flex-1 flex items-center justify-center" style={{ marginTop: 40, marginBottom: 20 }}>
        {scanning ? (
          <div className="relative flex items-center justify-center">
            {/* Outer glow ring */}
            <div
              className="pulse-ring absolute w-36 h-36 rounded-full"
              style={{ border: "2px solid rgba(0,180,180,0.5)", boxShadow: "0 0 30px rgba(0,180,180,0.3)" }}
            />
            {/* Inner spinning dashed ring */}
            <div
              className="spin absolute w-24 h-24 rounded-full"
              style={{ border: "2px dashed rgba(244,185,66,0.6)" }}
            />
            {/* Core dot */}
            <div
              className="w-4 h-4 rounded-full"
              style={{ background: "#00b4b4", boxShadow: "0 0 20px #00b4b4, 0 0 40px rgba(0,180,180,0.5)" }}
            />
            {/* Scan line */}
            <div
              className="scan-line absolute left-0 right-0 h-px overflow-hidden"
              style={{ background: "linear-gradient(90deg, transparent, rgba(0,180,180,0.8), transparent)", width: 144, left: -72 }}
            />
          </div>
        ) : (
          <div className="relative flex items-center justify-center">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{ background: "rgba(0,180,180,0.2)", border: "1.5px solid rgba(0,180,180,0.6)", boxShadow: "0 0 20px rgba(0,180,180,0.4)" }}
            >
              <Feather size={20} className="text-teal-300" />
            </div>
          </div>
        )}
      </div>

      {/* Overlay card — revealed after scan */}
      {revealed && (
        <div className="relative z-10 mx-4 mb-28 reveal">
          <div
            className="rounded-2xl overflow-hidden glow-card"
            style={{
              background: "linear-gradient(145deg, rgba(4,24,32,0.97), rgba(3,16,24,0.97))",
              border: "1px solid rgba(0,180,180,0.3)",
            }}
          >
            {/* Teal glow top edge */}
            <div
              className="h-0.5"
              style={{ background: "linear-gradient(90deg, transparent, #00b4b4, transparent)" }}
            />

            <div className="p-5">
              {/* Badge */}
              <div className="flex items-center justify-between mb-3">
                <div
                  className="flex items-center gap-2 px-3 py-1 rounded-full"
                  style={{ background: "rgba(244,185,66,0.12)", border: "1px solid rgba(244,185,66,0.3)" }}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-yellow-400 animate-pulse" />
                  <span className="text-yellow-300 text-[10px] font-bold tracking-wider uppercase">
                    Hidden Story
                  </span>
                </div>
                <button className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.06)" }}>
                  <X size={13} className="text-white/40" />
                </button>
              </div>

              {/* Title */}
              <h2 className="text-white font-bold text-lg leading-tight mb-2.5" style={{ textShadow: "0 0 20px rgba(0,180,180,0.3)" }}>
                Pele's Breath in the Lava Flow
              </h2>

              {/* Body */}
              <p className="text-white/60 text-sm leading-relaxed mb-4">
                Where lava meets the sea, Hawaiians say Pele breathes new land
                into existence. The volcanic glass — Pele's hair — drifts on
                the wind as her signature. Listen closely and you'll hear the
                hiss of creation itself.
              </p>

              {/* Tags */}
              <div className="flex gap-2 mb-4 flex-wrap">
                {["pele", "volcano", "sacred"].map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] px-2.5 py-0.5 rounded-full text-teal-400/70"
                    style={{ background: "rgba(0,180,180,0.1)", border: "1px solid rgba(0,180,180,0.2)" }}
                  >
                    #{tag}
                  </span>
                ))}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-3">
                <button
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm text-black"
                  style={{ background: "linear-gradient(135deg, #ff6b35, #e8735a)", boxShadow: "0 4px 20px rgba(255,107,53,0.4)" }}
                >
                  <Bookmark size={14} />
                  Save Layer
                </button>
                <button
                  className="w-11 h-11 flex items-center justify-center rounded-xl"
                  style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}
                >
                  <Share2 size={16} className="text-white/50" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {scanning && (
        <div className="relative z-10 mx-4 mb-28 text-center">
          <p
            className="text-teal-400/70 text-xs tracking-widest uppercase font-medium"
            style={{ textShadow: "0 0 12px rgba(0,180,180,0.6)" }}
          >
            Analyzing scene...
          </p>
        </div>
      )}

      {/* Bottom bar */}
      <div
        className="absolute bottom-0 left-0 right-0 h-24 flex items-start justify-around pt-3 px-8"
        style={{ background: "rgba(3,10,16,0.9)", backdropFilter: "blur(12px)", borderTop: "1px solid rgba(0,180,180,0.1)" }}
      >
        <div className="flex flex-col items-center gap-1 opacity-40">
          <div className="w-5 h-5 rounded bg-white/20" />
          <span className="text-white/40 text-[10px]">Explore</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <div className="w-5 h-5 rounded" style={{ background: "#00b4b4", boxShadow: "0 0 10px #00b4b4" }} />
          <span className="text-teal-400 text-[10px] font-medium">Explore</span>
        </div>
        <div className="flex flex-col items-center gap-1 opacity-40">
          <div className="w-5 h-5 rounded bg-white/20" />
          <span className="text-white/40 text-[10px]">Gallery</span>
        </div>
      </div>
    </div>
  );
}
