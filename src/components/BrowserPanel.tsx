import { useEffect, useRef, useState } from "react";
import type { ResMsg } from "../lib/tunnel";
import { fmtBytes, shortUrl } from "../lib/tunnel";
import { Icon, I, SectionTitle } from "./ui";

interface HistItem {
  id: number;
  url: string;
  method: string;
  status: number;
  ms: number;
  ok: boolean;
  res: ResMsg;
  at: number;
}

interface Props {
  online: boolean;
  request: (method: string, url: string) => Promise<ResMsg>;
}

const QUICK = [
  { label: "httpbin · ip", url: "https://httpbin.org/ip" },
  { label: "httpbin · get", url: "https://httpbin.org/get" },
  { label: "GitHub API", url: "https://api.github.com/rate_limit" },
  { label: "ifconfig", url: "https://ifconfig.me/ip" },
];

export default function BrowserPanel({ online, request }: Props) {
  const [url, setUrl] = useState("https://httpbin.org/get");
  const [method, setMethod] = useState("GET");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [cur, setCur] = useState<HistItem | null>(null);
  const [hist, setHist] = useState<HistItem[]>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("krot.hist") ?? "[]") as HistItem[];
      return raw.map((h, i) => ({ ...h, id: -(i + 1) }));
    } catch { return []; }
  });
  const [tab, setTab] = useState<"body" | "headers">("body");
  const idRef = useRef(1);

  useEffect(() => {
    try {
      const slim = hist.slice(0, 12).map(({ res, ...h }) => ({
        ...h,
        res: { ...res, body: res.body.slice(0, 32_000) },
      }));
      localStorage.setItem("krot.hist", JSON.stringify(slim));
    } catch { /* квота localStorage */ }
  }, [hist]);

  const normalize = (raw: string) => {
    let u = raw.trim();
    if (!u) return null;
    if (!/^https?:\/\//i.test(u)) u = "https://" + u;
    try { return new URL(u).toString(); } catch { return null; }
  };

  const go = async (rawUrl: string, m: string) => {
    const u = normalize(rawUrl);
    if (!u) { setErr("некорректный URL"); return; }
    setErr(null); setLoading(true); setUrl(rawUrl);
    const t0 = performance.now();
    try {
      const res = await request(m, u);
      const item: HistItem = {
        id: idRef.current++, url: u, method: m, status: res.status,
        ms: res.ms || Math.round(performance.now() - t0), ok: res.ok, res, at: Date.now(),
      };
      setCur(item);
      setHist((h) => [item, ...h].slice(0, 12));
      setTab("body");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const statusColor = !cur ? "" : cur.status === 0 ? "text-sky" : cur.ok ? "text-mint" : "text-rose";

  return (
    <div className="panel p-4">
      <SectionTitle n="04" right={
        <span className={`chip ${online ? "border-mint-dim text-mint" : "text-ink3"}`}>
          <span className={`led ${online ? "led-on" : "led-off"}`} style={{ width: 7, height: 7 }} />
          {online ? "через туннель" : "туннель не поднят"}
        </span>
      }>Консоль запросов</SectionTitle>

      <div className="flex gap-2">
        <select className="field w-[86px] px-2 text-center" value={method} onChange={(e) => setMethod(e.target.value)} disabled={!online}>
          {["GET", "POST", "HEAD"].map((m) => <option key={m}>{m}</option>)}
        </select>
        <input
          className="field flex-1"
          placeholder="https://адрес.который.заблокирован/…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && online && !loading) void go(url, method); }}
          disabled={!online}
          spellCheck={false}
        />
        <button className="btn btn-mint px-4 py-2 text-[12.5px] inline-flex items-center gap-2"
          disabled={!online || loading || !url.trim()} onClick={() => void go(url, method)}>
          <Icon d={I.send} size={13} />
          {loading ? "Идёт…" : "Пустить"}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 mt-2.5">
        {QUICK.map((q) => (
          <button key={q.url} className="btn px-2.5 py-1 text-[10.5px] font-mono"
            disabled={!online || loading} onClick={() => void go(q.url, "GET")}>
            {q.label}
          </button>
        ))}
      </div>

      {!online && !cur && !err && (
        <div className="mt-4 border border-dashed border-line p-5 text-center">
          <p className="font-mono text-[12px] text-ink3 leading-relaxed">
            // поднимите туннель во вкладке «Туннель» — и любой запрос отсюда уйдёт
            <br />// к выходному узлу, а вернётся ответом с того конца
          </p>
        </div>
      )}

      {err && (
        <div className="mt-4 border border-rose/40 bg-rose/5 p-3.5 font-mono text-[12px] text-rose reveal">
          ✕ {err}
        </div>
      )}

      {cur && (
        <div className="mt-4 reveal">
          <div className="flex items-center gap-3 flex-wrap">
            <span className={`font-display text-[22px] font-bold ${statusColor}`}>
              {cur.status === 0 ? "OK·opaque" : cur.status}
            </span>
            <span className="font-mono text-[12px] text-ink2">{cur.method} {shortUrl(cur.url)}</span>
            <span className="chip text-amber">{cur.ms} мс</span>
            <span className="chip text-sky">{fmtBytes(cur.res.bytes)}</span>
            {cur.res.note && <span className="chip text-ink3">{cur.res.note}</span>}
            {cur.res.truncated && <span className="chip text-rose">обрезано до 1.2 МБ</span>}
          </div>

          <div className="flex gap-1.5 mt-3">
            {(["body", "headers"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`btn px-3 py-1.5 text-[11px] font-mono ${tab === t ? "border-mint-dim text-mint" : ""}`}>
                {t === "body" ? `тело · ${fmtBytes(cur.res.bytes)}` : `заголовки · ${Object.keys(cur.res.headers).length}`}
              </button>
            ))}
          </div>

          <pre className="mt-2 bg-[#0a0f0d] border border-line p-3.5 text-[11.5px] leading-relaxed font-mono text-ink2 overflow-auto max-h-[300px] whitespace-pre-wrap break-words">
            {tab === "body"
              ? (cur.res.body || "(пустое тело)")
              : (Object.entries(cur.res.headers).map(([k, v]) => `${k}: ${v}`).join("\n") || "(заголовки недоступны — opaque-ответ)")}
          </pre>
        </div>
      )}

      {hist.length > 0 && (
        <div className="mt-4">
          <p className="label mb-2">журнал · {hist.length}</p>
          <div className="flex flex-col gap-1">
            {hist.map((h) => (
              <button key={h.id} onClick={() => { setCur(h); setUrl(h.url); setTab("body"); }}
                className={`flex items-center gap-3 px-2.5 py-1.5 text-left font-mono text-[11px] border transition-colors cursor-pointer ${cur?.id === h.id ? "border-mint-dim bg-[#13201a]" : "border-transparent hover:border-line hover:bg-panel2"}`}>
                <span className={`w-[34px] flex-none font-bold ${h.status === 0 ? "text-sky" : h.ok ? "text-mint" : "text-rose"}`}>
                  {h.status === 0 ? "opq" : h.status}
                </span>
                <span className="text-ink3 w-[44px] flex-none">{h.method}</span>
                <span className="truncate flex-1 text-ink2">{shortUrl(h.url)}</span>
                <span className="text-ink3 flex-none">{h.ms}мс</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
