import { useEffect, useRef } from "react";
import type { LogLevel, TunnelStats } from "../lib/tunnel";
import { fmtBytes, fmtUptime } from "../lib/tunnel";
import { SectionTitle } from "./ui";

export interface LogEntry { id: number; t: number; lvl: LogLevel; msg: string; }

/* ── спарклайн задержек ──────────────────────────────────────── */
export function Sparkline({ data }: { data: { t: number; ms: number }[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const dpr = window.devicePixelRatio || 1;
    const W = cv.clientWidth, H = 74;
    cv.width = W * dpr; cv.height = H * dpr;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    if (data.length < 2) {
      ctx.strokeStyle = "#2a3830";
      ctx.setLineDash([4, 5]);
      ctx.beginPath(); ctx.moveTo(0, H - 14); ctx.lineTo(W, H - 14); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#62786b";
      ctx.font = "10px JetBrains Mono, monospace";
      ctx.fillText("ждём пинги…", 8, H / 2 + 3);
      return;
    }
    const max = Math.max(60, ...data.map((d) => d.ms)) * 1.15;
    const pts = data.map((d, i) => [ (i / (data.length - 1)) * (W - 8) + 4, H - 8 - (d.ms / max) * (H - 22) ] as const);

    // область
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "rgba(78,230,160,0.22)");
    grad.addColorStop(1, "rgba(78,230,160,0)");
    ctx.beginPath();
    ctx.moveTo(pts[0][0], H);
    pts.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(pts[pts.length - 1][0], H);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // линия
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.strokeStyle = "#4ee6a0";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // последняя точка
    const [lx, ly] = pts[pts.length - 1];
    ctx.beginPath(); ctx.arc(lx, ly, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#ffb224"; ctx.fill();

    ctx.fillStyle = "#62786b";
    ctx.font = "9.5px JetBrains Mono, monospace";
    ctx.fillText(`пик ${Math.round(max / 1.15)} мс`, 8, 11);
  }, [data]);
  return <canvas ref={ref} className="w-full block" style={{ height: 74 }} />;
}

/* ── телеметрия ──────────────────────────────────────────────── */
export function StatsRow({ stats, role, tick }: { stats: TunnelStats; role: "client" | "exit"; tick: number }) {
  void tick;
  const online = stats.state === "online";
  const up = stats.connectedAt && online ? Date.now() - stats.connectedAt : 0;
  const cells = [
    { label: "пинг", value: stats.lastMs != null ? String(stats.lastMs) : "—", unit: "мс", color: stats.lastMs != null && stats.lastMs < 300 ? "text-mint" : "text-amber" },
    { label: "аптайм", value: online ? fmtUptime(up) : "0:00", unit: "", color: "text-ink" },
    { label: role === "exit" ? "запросы" : "ответы", value: String(stats.reqs), unit: "шт", color: "text-amber" },
    { label: "приём", value: fmtBytes(stats.recv), unit: "", color: "text-sky" },
    { label: "отдача", value: fmtBytes(stats.sent), unit: "", color: "text-sky" },
  ];
  return (
    <div className="grid grid-cols-5 divide-x divide-line border border-line bg-panel">
      {cells.map((c) => (
        <div key={c.label} className="px-2 py-2.5 text-center min-w-0">
          <p className={`font-display text-[15px] sm:text-[19px] font-bold leading-none truncate ${c.color}`}>
            {c.value}<span className="text-[9px] text-ink3 font-mono font-normal ml-0.5">{c.unit}</span>
          </p>
          <p className="label mt-1.5 text-[8.5px] sm:text-[9.5px]">{c.label}</p>
        </div>
      ))}
    </div>
  );
}

/* ── журнал ──────────────────────────────────────────────────── */
const LVL_COLOR: Record<LogLevel, string> = {
  info: "text-ink2", ok: "text-mint", warn: "text-amber", err: "text-rose",
};
const LVL_MARK: Record<LogLevel, string> = { info: "·", ok: "▸", warn: "▲", err: "✕" };

export function LogFeed({ logs }: { logs: LogEntry[] }) {
  const boxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = boxRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [logs.length]);
  return (
    <div className="panel p-4 flex flex-col min-h-0">
      <SectionTitle n="05">Журнал канала</SectionTitle>
      <div ref={boxRef} className="flex-1 overflow-y-auto max-h-[240px] min-h-[120px] bg-[#0a0f0d] border border-line p-2.5 font-mono text-[11px] leading-[1.7]">
        {logs.length === 0 && <p className="text-ink3">// тишина в эфире…</p>}
        {logs.map((l) => (
          <p key={l.id} className="log-line flex gap-2">
            <span className="text-ink3 flex-none">{new Date(l.t).toLocaleTimeString("ru-RU", { hour12: false })}</span>
            <span className={`flex-none ${LVL_COLOR[l.lvl]}`}>{LVL_MARK[l.lvl]}</span>
            <span className={LVL_COLOR[l.lvl] + " break-words min-w-0"}>{l.msg}</span>
          </p>
        ))}
        <span className="caret text-mint">▍</span>
      </div>
    </div>
  );
}
