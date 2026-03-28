import { MapPin, Bookmark, Share2, X } from "lucide-react";

function WavePattern() {
  return (
    <svg viewBox="0 0 400 40" preserveAspectRatio="none" className="w-full h-full">
      <path
        d="M0,20 C50,5 100,35 150,20 C200,5 250,35 300,20 C350,5 400,35 400,20 L400,40 L0,40 Z"
        fill="rgba(255,107,53,0.15)"
      />
      <path
        d="M0,25 C60,10 120,40 180,25 C240,10 300,40 360,25 C380,18 400,30 400,25 L400,40 L0,40 Z"
        fill="rgba(244,185,66,0.1)"
      />
    </svg>
  );
}

function LeiFlower({ x, y, size = 20, color = "#ff6b35", opacity = 0.6 }: { x: number; y: number; size?: number; color?: string; opacity?: number }) {
  return (
    <svg
      className="absolute pointer-events-none"
      style={{ left: x, top: y, width: size, height: size, opacity }}
      viewBox="0 0 40 40"
    >
      {[0, 60, 120, 180, 240, 300].map((angle, i) => {
        const rad = (angle * Math.PI) / 180;
        const cx = 20 + Math.cos(rad) * 10;
        const cy = 20 + Math.sin(rad) * 10;
        return <ellipse key={i} cx={cx} cy={cy} rx="6" ry="9" fill={color} transform={`rotate(${angle}, ${cx}, ${cy})`} />;
      })}
      <circle cx="20" cy="20" r="7" fill="#fde68a" />
    </svg>
  );
}

function PlumeriaIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none">
      {[0, 72, 144, 216, 288].map((angle, i) => {
        const rad = (angle * Math.PI) / 180;
        const cx = 16 + Math.cos(rad) * 8;
        const cy = 16 + Math.sin(rad) * 8;
        return (
          <ellipse
            key={i}
            cx={cx}
            cy={cy}
            rx="5"
            ry="8"
            fill="#fbbf24"
            transform={`rotate(${angle}, ${cx}, ${cy})`}
            opacity="0.9"
          />
        );
      })}
      <circle cx="16" cy="16" r="5" fill="#fde68a" />
    </svg>
  );
}

function MakaiPattern() {
  return (
    <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="w-full h-8">
      {/* Traditional Hawaiian kapa-inspired geometric border */}
      {Array.from({ length: 20 }, (_, i) => (
        <g key={i} transform={`translate(${i * 22}, 0)`}>
          <rect x="2" y="20" width="18" height="4" fill="rgba(244,185,66,0.5)" />
          <polygon points="11,8 18,20 4,20" fill="rgba(255,107,53,0.45)" />
          <polygon points="11,52 18,40 4,40" fill="rgba(255,107,53,0.3)" />
        </g>
      ))}
    </svg>
  );
}

export function HawaiianCultural() {
  return (
    <div className="relative w-full h-screen overflow-hidden" style={{ background: "#0a1520" }}>
      <style>{`
        @keyframes lei-sway {
          0%, 100% { transform: rotate(-3deg) translateY(0); }
          50% { transform: rotate(3deg) translateY(-4px); }
        }
        @keyframes wave-scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes glow-warm {
          0%, 100% { opacity: 0.6; }
          50% { opacity: 1; }
        }
        .lei-sway { animation: lei-sway 4s ease-in-out infinite; }
        .wave-scroll { animation: wave-scroll 8s linear infinite; }
        .glow-warm { animation: glow-warm 2.5s ease-in-out infinite; }
      `}</style>

      {/* Camera background — warm Hawaiian sunset tones */}
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(160deg, #1a0f08 0%, #0d1520 30%, #081220 55%, #041020 100%)",
        }}
      >
        {/* Subtle water shimmer */}
        <div
          className="absolute bottom-0 left-0 right-0 h-48 opacity-20"
          style={{
            background: "linear-gradient(0deg, rgba(255,107,53,0.3) 0%, transparent 100%)",
          }}
        />
      </div>

      {/* Floating lei decorations */}
      <LeiFlower x={20} y={100} size={28} color="#ff6b35" opacity={0.5} />
      <LeiFlower x={340} y={80} size={22} color="#f4b942" opacity={0.45} />
      <LeiFlower x={10} y={280} size={18} color="#e8735a" opacity={0.35} />
      <LeiFlower x={355} y={300} size={16} color="#ff6b35" opacity={0.3} />
      <div className="lei-sway" style={{ position: "absolute", top: 60, left: 160 }}>
        <LeiFlower x={0} y={0} size={14} color="#f4b942" opacity={0.4} />
      </div>

      {/* Top Hawaiian header */}
      <div className="relative z-10 px-5 pt-14">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <PlumeriaIcon className="w-7 h-7" />
            <div>
              <div className="text-white font-bold text-base tracking-wide" style={{ fontFamily: "'Georgia', serif" }}>
                LocalLens
              </div>
              <div className="text-orange-300/60 text-[9px] tracking-[0.2em] uppercase">
                Aloha · Discover · Share
              </div>
            </div>
          </div>
          <div
            className="px-3 py-1.5 rounded-full text-[10px] font-bold tracking-wider"
            style={{
              background: "rgba(255,107,53,0.15)",
              border: "1px solid rgba(255,107,53,0.35)",
              color: "#ff9a70",
            }}
          >
            🌺 LIVE
          </div>
        </div>
      </div>

      {/* Traditional kapa border stripe */}
      <div className="relative z-10 mt-4 overflow-hidden h-8">
        <MakaiPattern />
      </div>

      {/* Center viewfinder — decorative Hawaiian frame */}
      <div className="relative z-10 flex items-center justify-center" style={{ height: 200, marginTop: 16 }}>
        <div className="relative">
          {/* Corner elements inspired by Hawaiian quilting */}
          {[
            { top: -4, left: -4, rotate: 0 },
            { top: -4, right: -4, rotate: 90 },
            { bottom: -4, left: -4, rotate: 270 },
            { bottom: -4, right: -4, rotate: 180 },
          ].map((pos, i) => (
            <div
              key={i}
              className="absolute w-6 h-6"
              style={{
                ...pos,
                transform: `rotate(${pos.rotate || 0}deg)`,
                borderTop: "2.5px solid rgba(244,185,66,0.7)",
                borderLeft: "2.5px solid rgba(244,185,66,0.7)",
              }}
            />
          ))}
          {/* Inner frame */}
          <div
            className="w-32 h-32 rounded-full flex items-center justify-center"
            style={{
              border: "1.5px solid rgba(255,107,53,0.4)",
              boxShadow: "0 0 30px rgba(255,107,53,0.2), inset 0 0 20px rgba(255,107,53,0.05)",
            }}
          >
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center glow-warm"
              style={{
                border: "1.5px dashed rgba(244,185,66,0.5)",
              }}
            >
              <PlumeriaIcon className="w-10 h-10" />
            </div>
          </div>
        </div>
      </div>

      {/* Wave separator */}
      <div className="relative z-10 h-10 overflow-hidden mx-0" style={{ marginTop: 8 }}>
        <WavePattern />
      </div>

      {/* AR Overlay Card — Hawaiian cultural style */}
      <div className="relative z-10 mx-4 mt-2">
        <div
          className="rounded-3xl overflow-hidden"
          style={{
            background: "linear-gradient(145deg, rgba(20,10,5,0.96), rgba(10,18,28,0.97))",
            border: "1.5px solid rgba(244,185,66,0.25)",
            boxShadow: "0 8px 40px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,107,53,0.1) inset",
          }}
        >
          {/* Gold top bar */}
          <div
            className="px-5 pt-4 pb-3 flex items-center justify-between"
            style={{ borderBottom: "1px solid rgba(244,185,66,0.12)" }}
          >
            <div className="flex items-center gap-2">
              <div className="text-base">🌋</div>
              <div>
                <div className="text-[9px] tracking-[0.25em] uppercase font-bold" style={{ color: "#f4b942" }}>
                  Nā Mo'olelo Hawai'i
                </div>
                <div className="text-[9px] text-white/40">Hawaiian Legend</div>
              </div>
            </div>
            <button className="w-7 h-7 rounded-full flex items-center justify-center" style={{ background: "rgba(255,255,255,0.05)" }}>
              <X size={12} className="text-white/40" />
            </button>
          </div>

          <div className="px-5 pt-4 pb-5">
            {/* Title */}
            <h2
              className="font-bold leading-tight mb-1"
              style={{
                fontSize: "18px",
                color: "#fde8c8",
                fontFamily: "'Georgia', serif",
                textShadow: "0 0 20px rgba(255,107,53,0.3)",
              }}
            >
              Pele's Sacred Fire Mountain
            </h2>
            {/* Hawaiian subtitle */}
            <p className="text-[11px] italic mb-3" style={{ color: "#f4b94270" }}>
              "He ahi kā Pele" — Pele's fire burns
            </p>

            <p className="text-sm leading-relaxed mb-4" style={{ color: "rgba(253,232,200,0.6)" }}>
              Madame Pele, the goddess of volcanoes, chose Kīlauea as her
              eternal home. The lava she sends to the sea creates new land for
              her children — each eruption a gift and a warning. Locals never
              remove lava rocks, lest they carry Pele's curse.
            </p>

            {/* Location with island motif */}
            <div className="flex items-center gap-1.5 mb-4">
              <MapPin size={11} style={{ color: "#f4b942" }} />
              <span className="text-[11px]" style={{ color: "#f4b94280" }}>Kīlauea, Hawai'i Island</span>
              <span className="text-[11px] ml-auto" style={{ color: "#f4b94250" }}>🌺 247 aloha</span>
            </div>

            {/* Kapa border accent */}
            <div className="h-px mb-4" style={{ background: "linear-gradient(90deg, transparent, rgba(244,185,66,0.3), transparent)" }} />

            {/* Actions — Hawaiian warm color */}
            <div className="flex items-center gap-3">
              <button
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-bold"
                style={{
                  background: "linear-gradient(135deg, #ff6b35, #f4b942)",
                  color: "#1a0800",
                  boxShadow: "0 4px 20px rgba(255,107,53,0.35)",
                }}
              >
                <Bookmark size={14} />
                E Mālama — Save
              </button>
              <button
                className="w-11 h-11 flex items-center justify-center rounded-2xl"
                style={{ background: "rgba(244,185,66,0.08)", border: "1px solid rgba(244,185,66,0.2)" }}
              >
                <Share2 size={15} style={{ color: "rgba(244,185,66,0.6)" }} />
              </button>
            </div>
          </div>

          {/* Bottom wave decoration */}
          <div className="h-6 overflow-hidden">
            <WavePattern />
          </div>
        </div>
      </div>

      {/* Bottom nav */}
      <div
        className="absolute bottom-0 left-0 right-0 h-20 flex items-start justify-around pt-3 px-8"
        style={{
          background: "rgba(10,5,2,0.92)",
          backdropFilter: "blur(12px)",
          borderTop: "1px solid rgba(244,185,66,0.12)",
        }}
      >
        <div className="flex flex-col items-center gap-1 opacity-40">
          <div className="w-5 h-5 rounded" style={{ background: "rgba(244,185,66,0.3)" }} />
          <span className="text-[10px]" style={{ color: "rgba(244,185,66,0.4)" }}>Explore</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <div className="w-5 h-5 rounded" style={{ background: "#ff6b35", boxShadow: "0 0 10px #ff6b35" }} />
          <span className="text-[10px] font-medium" style={{ color: "#ff9a70" }}>Explore</span>
        </div>
        <div className="flex flex-col items-center gap-1 opacity-40">
          <div className="w-5 h-5 rounded" style={{ background: "rgba(244,185,66,0.3)" }} />
          <span className="text-[10px]" style={{ color: "rgba(244,185,66,0.4)" }}>Gallery</span>
        </div>
      </div>
    </div>
  );
}
