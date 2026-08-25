import { useEffect, useRef } from "react";
import type { LogLevel, TunnelRole, TunnelStats } from "../lib/tunnel";
import { fmtUptime } from "../lib/tunnel";
import { SectionTitle } from "./ui";

export interface LogEntry { id: number; t: number; lvl: LogLevel; msg: string }

/* ── спарклайн задержек ─────────────────────────────────────── */
export function Sparkline({ data }: { data: number[] }) {
  const w = 300, h = 56, pad = 3;
  const max = Math.max(60, ...data);
  const pts = data.map((v, i) => {
    const x = pad + (i / Math.max(1, data.length - 1)) * (w - pad * 2);
    const y = h - pad - (v / max) * (h - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = pts.join(" ");
  const area = data.length > 1 ? `M${pts.join(" L")} L${w - pad},${h - pad} L${pad},${h - pad} Z` : "";
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[56px]">
      {data.length > 1 && <path d={area} fill="rgba(78,230,160,0.09)" />}
      {data.length > 1 && <polyline points={line} fill="none" stroke="#4ee6a0" strokeWidth="1.6" />}
      {data.length > 1 && pts[pts.length - 1] && (
        <circle cx={pts[pts.length - 1].split(",")[0]} cy={pts[pts.length - 1].split(",")[1]} r="2.6" fill="#4ee6a0" />
      )}
      {data.length === 0 && (
        <text x={w / 2} y={h / 2 + 3} textAnchor="middle" fontSize="9" fill="#62786b" fontFamily="JetBrains Mono, monospace">
          нет данных — поднимите туннель
        </text>
      )}
    </svg>
  );
}

/* ── крупные счётчики ───────────────────────────────────────── */
export function StatsRow({ stats, role, tick }: { stats: TunnelStats; role: TunnelRole; tick: number }) {
  void tick; // тик перерисовывает аптайм
  const up = stats.connectedAt ? fmtUptime(Date.now() - stats.connectedAt) : "—";
  const cells: { label: string; value: string; color: string }[] = [
    { label: "задержка", value: stats.lastMs != null ? `${stats.lastMs}мс` : "—", color: "#4ee6a0" },
    { label: "запросы", value: String(stats.reqs), color: "#ffb224" },
    { label: "сообщ.", value: String(stats.sent + stats.recv), color: "#59d8e6" },
    { label: role === "exit" ? "в работе" : "аптайм", value: up, color: "#e9f1ea" },
  ];
  return (
    <div className="grid grid-cols-4 gap-2">
      {cells.map((c) => (
        <div key={c.label} className="panel-flat px-2 py-2.5 text-center">
          <p className="font-display text-[14px] font-bold leading-none" style={{ color: c.color }}>{c.value}</p>
          <p className="label mt-1.5 text-[8.5px] sm:text-[9.5px]">{c.label}</p>
        </div>
      ))}
    </div>
  );
}

/* ── живой журнал ───────────────────────────────────────────── */
const LVL: Record<LogLevel, { c: string; tag: string }> = {
  info: { c: "#9db2a5", tag: "··" },
  ok: { c: "#4ee6a0", tag: "ok" },
  warn: { c: "#ffb224", tag: "!!" },
  err: { c: "#ff6b5e", tag: "xx" },
};

export function LogFeed({ logs }: { logs: LogEntry[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollTo({ top: ref.current.scrollHeight }); }, [logs]);
  return (
    <div className="panel-flat p-3">
      <SectionTitle n="log">Журнал</SectionTitle>
      <div ref={ref} className="h-[190px] overflow-y-auto flex flex-col gap-[3px] font-mono text-[10.5px] leading-snug">
        {logs.length === 0 && <p className="text-ink3">// тихо. поднимите туннель — здесь появится жизнь</p>}
        {logs.map((l) => {
          const m = LVL[l.lvl];
          const time = new Date(l.t).toLocaleTimeString("ru-RU", { hour12: false });
          return (
            <p key={l.id} className="log-line whitespace-pre-wrap break-words">
              <span className="text-ink3">{time}</span>{" "}
              <span style={{ color: m.c }}>[{m.tag}]</span>{" "}
              <span className={l.lvl === "err" ? "text-rose" : l.lvl === "warn" ? "text-amber" : "text-ink2"}>{l.msg}</span>
            </p>
          );
        })}
        <span className="caret text-mint">▌</span>
      </div>
    </div>
  );
}
