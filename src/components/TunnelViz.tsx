import type { LinkState } from "../lib/tunnel";

const RING_COLOR: Record<LinkState, string> = {
  idle: "#2a3830",
  connecting: "#ffb224",
  online: "#4ee6a0",
  closed: "#ff6b5e",
};

export default function TunnelViz({ state, lastMs }: { state: LinkState; lastMs: number | null }) {
  const c = RING_COLOR[state];
  const live = state === "online";
  return (
    <div className="relative w-full aspect-square max-w-[300px] mx-auto select-none">
      <svg viewBox="0 0 300 300" className="w-full h-full">
        {/* внешние кольца тоннеля */}
        <g className="ring-spin" style={{ transformBox: "fill-box" }}>
          <circle cx="150" cy="150" r="132" fill="none" stroke={c} strokeOpacity="0.22" strokeWidth="1" strokeDasharray="3 9" />
        </g>
        <g className="ring-spin-rev" style={{ transformBox: "fill-box" }}>
          <circle cx="150" cy="150" r="106" fill="none" stroke={c} strokeOpacity="0.3" strokeWidth="1.2" strokeDasharray="26 14 4 14" />
        </g>
        <g className="ring-spin" style={{ transformBox: "fill-box" }}>
          <circle cx="150" cy="150" r="78" fill="none" stroke={c} strokeOpacity="0.4" strokeWidth="1.4" strokeDasharray="2 7" />
        </g>
        <circle cx="150" cy="150" r="52" fill="none" stroke={c} strokeOpacity="0.55" strokeWidth="1.6" strokeDasharray={live ? undefined : "5 5"} className={live ? "dash-flow" : ""} />

        {/* трасса пакета */}
        <line x1="38" y1="150" x2="104" y2="150" stroke={c} strokeOpacity="0.5" strokeWidth="1.6" strokeDasharray="6 8" className={live ? "dash-flow" : ""} />
        <line x1="196" y1="150" x2="262" y2="150" stroke={c} strokeOpacity="0.5" strokeWidth="1.6" strokeDasharray="6 8" className={live ? "dash-flow" : ""} />

        {/* узел: вы */}
        <g>
          <rect x="16" y="128" width="44" height="44" fill="#121a16" stroke={c} strokeOpacity="0.8" strokeWidth="1.4" />
          <rect x="16" y="128" width="44" height="6" fill={c} fillOpacity="0.25" />
          <text x="38" y="154" textAnchor="middle" fill="#e9f1ea" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="600">ВЫ</text>
          <text x="38" y="192" textAnchor="middle" fill="#62786b" fontSize="8.5" fontFamily="JetBrains Mono, monospace">закрытая сеть</text>
        </g>
        {/* узел: выход */}
        <g>
          <rect x="240" y="128" width="44" height="44" fill="#121a16" stroke={c} strokeOpacity="0.8" strokeWidth="1.4" />
          <rect x="240" y="128" width="44" height="6" fill={c} fillOpacity="0.25" />
          <text x="262" y="154" textAnchor="middle" fill="#e9f1ea" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fontWeight="600">ВЫХОД</text>
          <text x="262" y="192" textAnchor="middle" fill="#62786b" fontSize="8.5" fontFamily="JetBrains Mono, monospace">свободный inet</text>
        </g>

        {/* ядро */}
        <circle cx="150" cy="150" r="30" fill="#0e1512" stroke={c} strokeWidth="1.6" />
        <circle cx="150" cy="150" r="30" fill={c} fillOpacity="0.07" />
        <text x="150" y="146" textAnchor="middle" fill={c} fontSize="17" fontFamily="Unbounded, sans-serif" fontWeight="700">
          {live && lastMs != null ? lastMs : state === "connecting" ? "···" : "—"}
        </text>
        <text x="150" y="162" textAnchor="middle" fill="#62786b" fontSize="8.5" fontFamily="JetBrains Mono, monospace" letterSpacing="2">
          {live ? "МС · RTC" : state === "connecting" ? "СБОРКА" : state === "closed" ? "ОБРЫВ" : "ОЖИДАНИЕ"}
        </text>

        {/* бегущие пакеты */}
        {live && (
          <>
            <circle r="3.4" fill="#4ee6a0">
              <animateMotion dur="1.5s" repeatCount="indefinite" path="M38 150 H104" />
            </circle>
            <circle r="2.4" fill="#ffb224">
              <animateMotion dur="1.5s" begin="0.75s" repeatCount="indefinite" path="M262 150 H196" />
            </circle>
            <circle r="2" fill="#59d8e6" opacity="0.9">
              <animateMotion dur="2.6s" repeatCount="indefinite" path="M150 18 A132 132 0 1 1 149.9 18" />
            </circle>
          </>
        )}
      </svg>
    </div>
  );
}
