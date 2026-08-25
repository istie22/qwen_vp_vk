import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";

/* ── иконки (инлайн-SVG, без внешних библиотек) ──────────────── */
export function Icon({ d, size = 15, sw = 1.8 }: { d: string; size?: number; sw?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
export const I = {
  copy: "M8 8V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-3 M5 8h9a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z",
  check: "M4.5 12.5 10 18 19.5 7",
  bolt: "M13 2 4.5 13.5H11L9.5 22 19 10h-6.5L13 2Z",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-9-9h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18",
  down: "M12 3v12m0 0 4.5-4.5M12 15 7.5 10.5 M4 20h16",
  qr: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM21 14v3M17 21h4M14 21v-1",
  x: "M6 6l12 12M18 6 6 18",
  send: "M4 12 20 4l-4.5 16-4-6.5L4 12Zm7.5 5.5L20 4",
  plug: "M9 3v5m6-5v5M6 8h12l-1 6a5 5 0 0 1-10 0L6 8Zm6 11v2",
  bridge: "M2 17h20M4 17v-4a8 8 0 0 1 16 0v4M8 17v-3.2M12 17v-5M16 17v-3.2",
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14Zm0 0A2.5 2.5 0 0 0 6.5 22H20v-5",
  layers: "m12 2 9 5-9 5-9-5 9-5Zm-9 10 9 5 9-5m-18 5 9 5 9-5",
  refresh: "M20 12a8 8 0 1 1-2.3-5.6M20 3v4h-4",
  link: "M10 14a4 4 0 0 0 6 .5l3-3a4 4 0 0 0-5.7-5.6l-1.5 1.5M14 10a4 4 0 0 0-6-.5l-3 3a4 4 0 0 0 5.7 5.6l1.5-1.5",
  tunnel: "M4 20v-6a8 8 0 0 1 16 0v6M8.5 20v-5a3.5 3.5 0 0 1 7 0v5M2 20h20",
  doc: "M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm8 0v5h5M9 13h7M9 17h5",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z",
};

/* ── копирование ─────────────────────────────────────────────── */
export async function copyText(s: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(s); return true; }
  catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = s; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      document.execCommand("copy"); ta.remove();
      return true;
    } catch { return false; }
  }
}

export function CopyBtn({ text, label = "Копировать", small }: { text: string; label?: string; small?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      className={`btn inline-flex items-center gap-2 ${small ? "px-2.5 py-1.5 text-[11.5px]" : "px-3.5 py-2 text-[12.5px]"} ${done ? "border-mint-dim text-mint" : ""}`}
      onClick={async () => {
        if (await copyText(text)) { setDone(true); window.setTimeout(() => setDone(false), 1600); }
      }}
    >
      <Icon d={done ? I.check : I.copy} size={13} />
      {done ? "Готово" : label}
    </button>
  );
}

/* ── мелочи ──────────────────────────────────────────────────── */
export function Led({ state }: { state: "off" | "wait" | "on" | "err" }) {
  return <span className={`led led-${state}`} />;
}

export function SectionTitle({ n, children, right }: { n: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-3">
      <div className="flex items-center gap-2.5">
        <span className="font-mono text-[10.5px] text-amber tracking-widest">{n}</span>
        <h2 className="font-display text-[12.5px] font-semibold tracking-[0.14em] uppercase text-ink">{children}</h2>
      </div>
      {right}
    </div>
  );
}

export function Meter({ v, color }: { v: number; color: string }) {
  return (
    <span className="inline-flex gap-[3px] items-end" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="w-[5px] inline-block"
          style={{ height: 5 + i * 2.5, background: i < v ? color : "#24322b" }} />
      ))}
    </span>
  );
}

export function QRBox({ value, size = 138 }: { value: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [fail, setFail] = useState(false);
  useEffect(() => {
    let alive = true;
    setFail(false);
    const el = ref.current;
    if (!el) return;
    QRCode.toCanvas(el, value, {
      width: size, margin: 1, errorCorrectionLevel: "L",
      color: { dark: "#0b100e", light: "#e9f1ea" },
    }, (e) => { if (alive && e) setFail(true); });
    return () => { alive = false; };
  }, [value, size]);
  return (
    <div className="flex-none grid place-items-center bg-[#e9f1ea] border border-line2 p-2 self-start"
      style={{ width: size + 18, height: size + 18 }}>
      {fail
        ? <p className="font-mono text-[9px] text-rose text-center leading-tight">QR<br />недоступен</p>
        : <canvas ref={ref} style={{ width: size, height: size }} />}
    </div>
  );
}
