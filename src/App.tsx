import { useCallback, useEffect, useRef, useState } from "react";
import BrowserPanel from "./components/BrowserPanel";
import BridgePanel from "./components/BridgePanel";
import ClientPanel from "./components/ClientPanel";
import ManualPanel from "./components/ManualPanel";
import PresetsPanel from "./components/PresetsPanel";
import RepoPanel from "./components/RepoPanel";
import { LogFeed, Sparkline, StatsRow, type LogEntry } from "./components/StatsLog";
import TunnelViz from "./components/TunnelViz";
import { Icon, I, Led } from "./components/ui";
import {
  dataChannelAdapter, fmtUptime, makeExitHandler, TunnelLink, webSocketAdapter,
  type LinkState, type LogLevel, type TunnelRole,
} from "./lib/tunnel";
import { acceptAnswer, createCaller, createResponder, watchConnection } from "./lib/webrtc";

/* ── сигналинг из ссылки (#s=…&as=exit|answer) ───────────────── */
const fragment = (() => {
  try {
    const h = new URLSearchParams(location.hash.slice(1));
    const s = h.get("s");
    const as = h.get("as");
    if (s) history.replaceState(null, "", location.pathname + location.search);
    return { s, as };
  } catch { return { s: null as string | null, as: null as string | null }; }
})();

type Tab = "tunnel" | "bridge" | "repo" | "presets" | "manual";

const STATUS_TEXT: Record<LinkState, string> = {
  idle: "ОФЛАЙН", connecting: "СБОРКА КАНАЛА", online: "В ЭФИРЕ", closed: "ОБРЫВ",
};

export default function App() {
  const [tab, setTab] = useState<Tab>(() => (fragment.as === "exit" ? "bridge" : "tunnel"));
  const [state, setState] = useState<LinkState>("idle");
  const [role, setRole] = useState<TunnelRole>("client");
  const [offer, setOffer] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const [exitBusy, setExitBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);

  const linkRef = useRef<TunnelLink | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const logId = useRef(1);
  const toastId = useRef(1);

  const log = useCallback((lvl: LogLevel, msg: string) => {
    setLogs((prev) => [...prev.slice(-130), { id: logId.current++, t: Date.now(), lvl, msg }]);
  }, []);

  const toast = useCallback((msg: string) => {
    const id = toastId.current++;
    setToasts((t) => [...t, { id, msg }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  /* ── жизненный цикл ссылки ─────────────────────────────────── */
  const onStateChange = useCallback((s: LinkState) => {
    setState(s);
    if (s === "online") { log("ok", "туннель поднят — канал горячий"); toast("туннель поднят"); }
    if (s === "closed") {
      window.setTimeout(() => {
        linkRef.current = null;
        setOffer(null); setAnswer(null); setExitBusy(false);
        setState("idle");
        if (pcRef.current) { pcRef.current.close(); pcRef.current = null; }
        if (wsRef.current) { try { wsRef.current.close(); } catch { /* noop */ } wsRef.current = null; }
      }, 40);
    }
  }, [log, toast]);

  const wireLink = useCallback((link: TunnelLink, r: TunnelRole) => {
    linkRef.current = link;
    setRole(r);
    if (r === "exit") link.onRequest = makeExitHandler((m) => link.send(m), log);
  }, [log]);

  const stop = useCallback(() => {
    if (!linkRef.current) return;
    log("warn", "разрыв по команде оператора");
    linkRef.current.shutdown("остановлено вручную");
  }, [log]);

  /* ── клиент: P2P-вызов ─────────────────────────────────────── */
  const callP2P = useCallback(async () => {
    try {
      log("info", "собираем WebRTC-вызов (STUN, ICE)…");
      const { pc, channel, offer: o } = await createCaller();
      pcRef.current = pc;
      const adapter = dataChannelAdapter(
        channel,
        () => linkRef.current?.goOnline(),
        (raw) => linkRef.current?.handle(raw),
        () => { if (linkRef.current && linkRef.current.stats.state !== "closed") linkRef.current.shutdown("канал данных закрыт"); },
      );
      const link = new TunnelLink("client", adapter, log, onStateChange);
      link.attachPeerWatcher(watchConnection(pc, (s) => {
        if (s === "failed" || s === "disconnected" || s === "closed") link.shutdown("p2p-соединение " + s);
      }));
      wireLink(link, "client");
      setOffer(o);
      log("ok", `вызов готов · ${o.length} символов сигналинга — передайте на выход`);
      toast("вызов создан — передайте строку");
      if (channel.readyState === "open") link.goOnline();
    } catch (e) {
      log("err", "не удалось создать вызов: " + (e as Error).message);
      toast("ошибка вызова — см. журнал");
    }
  }, [log, onStateChange, toast, wireLink]);

  /* ── клиент: принять ответ ─────────────────────────────────── */
  const acceptAnswerFromExit = useCallback(async (ans: string) => {
    const pc = pcRef.current;
    if (!pc || !linkRef.current) { log("err", "нет активного вызова — создайте его заново"); return; }
    try {
      log("info", "принимаем ANSWER, сводим ICE-пары…");
      await acceptAnswer(pc, ans);
    } catch (e) {
      log("err", "ответ не принят: " + (e as Error).message);
      toast("битый ANSWER — проверьте строку");
    }
  }, [log, toast]);

  /* ── выход: принять offer ──────────────────────────────────── */
  const acceptOffer = useCallback(async (offerStr: string) => {
    setExitBusy(true);
    try {
      log("info", "разбираем offer клиента…");
      const { pc, channelPromise, answer: a } = await createResponder(offerStr);
      pcRef.current = pc;
      setAnswer(a);
      log("ok", `ответ готов · ${a.length} символов — верните клиенту`);
      toast("ответ готов — верните клиенту");
      channelPromise
        .then((channel) => {
          const adapter = dataChannelAdapter(
            channel,
            () => linkRef.current?.goOnline(),
            (raw) => linkRef.current?.handle(raw),
            () => { if (linkRef.current && linkRef.current.stats.state !== "closed") linkRef.current.shutdown("канал данных закрыт"); },
          );
          const link = new TunnelLink("exit", adapter, log, onStateChange);
          link.attachPeerWatcher(watchConnection(pc, (s) => {
            if (s === "failed" || s === "disconnected" || s === "closed") link.shutdown("p2p-соединение " + s);
          }));
          wireLink(link, "exit");
          log("info", "выходной узел на связи, жду запросы");
          if (channel.readyState === "open") link.goOnline();
        })
        .catch((e: Error) => log("err", e.message));
    } catch (e) {
      log("err", "offer отклонён: " + (e as Error).message);
      toast("битый offer — проверьте строку");
    } finally {
      setExitBusy(false);
    }
  }, [log, onStateChange, toast, wireLink]);

  /* ── клиент: WS-реле ───────────────────────────────────────── */
  const callWS = useCallback((url: string) => {
    try {
      log("info", "стучимся в реле: " + url);
      let link: TunnelLink | null = null;
      const { adapter, ws } = webSocketAdapter(
        url, "client",
        () => link?.goOnline(),
        (raw) => link?.handle(raw),
        (why) => { if (link && link.stats.state !== "closed") { log("warn", why); link.shutdown(why); } },
      );
      wsRef.current = ws;
      link = new TunnelLink("client", adapter, log, onStateChange);
      wireLink(link, "client");
    } catch (e) {
      log("err", "ws-подключение не удалось: " + (e as Error).message);
    }
  }, [log, onStateChange, wireLink]);

  /* ── пинг и тик телеметрии ─────────────────────────────────── */
  useEffect(() => {
    if (state !== "online") return;
    const p = window.setInterval(() => { linkRef.current?.ping().catch((e: Error) => log("warn", e.message)); }, 2500);
    linkRef.current?.ping().catch(() => undefined);
    return () => window.clearInterval(p);
  }, [state, log]);

  useEffect(() => {
    if (state !== "online") return;
    const t = window.setInterval(() => setTick((x) => x + 1), 500);
    return () => window.clearInterval(t);
  }, [state]);

  useEffect(() => () => { linkRef.current?.shutdown("страница закрыта"); }, []);

  const stats = linkRef.current?.stats ?? { state, sent: 0, recv: 0, reqs: 0, connectedAt: null, latencies: [], lastMs: null };
  const online = state === "online";
  const ledState = online ? "on" : state === "connecting" ? "wait" : state === "closed" ? "err" : "off";

  const TABS: { id: Tab; name: string; icon: string }[] = [
    { id: "tunnel", name: "Туннель", icon: I.tunnel },
    { id: "bridge", name: "Мост", icon: I.bridge },
    { id: "repo", name: "Файлы", icon: I.folder },
    { id: "presets", name: "Пресеты", icon: I.layers },
    { id: "manual", name: "Руководство", icon: I.doc },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <div className="noise" aria-hidden />

      {/* ── шапка ── */}
      <header className="border-b border-line bg-bg2/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-[1200px] mx-auto px-4 h-[58px] flex items-center gap-4">
          <div className="flex items-center gap-2.5 mr-2">
            <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden>
              <rect width="32" height="32" rx="6" fill="#0e1512" stroke="#24322b" />
              <circle cx="16" cy="16" r="9" fill="none" stroke="#4ee6a0" strokeWidth="2.2" strokeDasharray="4 3" className={online ? "dash-flow" : ""} />
              <circle cx="16" cy="16" r="3.2" fill={online ? "#4ee6a0" : "#ffb224"} />
            </svg>
            <div className="leading-none">
              <p className="font-display font-bold text-[17px] tracking-[0.08em]">КРОТ</p>
              <p className="font-mono text-[8.5px] text-ink3 tracking-[0.22em] mt-[3px]">ТУННЕЛЬ // БЕЛЫЙ СПИСОК</p>
            </div>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)}
                className={`btn px-3 sm:px-4 py-2 text-[12px] inline-flex items-center gap-2 flex-none ${tab === t.id ? "border-mint-dim text-mint bg-[#15251d]" : "border-transparent bg-transparent text-ink2"}`}>
                <Icon d={t.icon} size={14} />
                <span className="hidden sm:inline">{t.name}</span>
              </button>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            {online && stats.connectedAt && (
              <span className="chip text-ink3 hidden md:inline-flex" key={tick}>↑ {fmtUptime(Date.now() - stats.connectedAt)}</span>
            )}
            <span className={`chip ${online ? "border-mint-dim text-mint" : state === "connecting" ? "border-amber-dim text-amber" : "text-ink3"}`}>
              <Led state={ledState} /> {STATUS_TEXT[state]}
            </span>
          </div>
        </div>
      </header>

      {/* ── тело ── */}
      <main className="max-w-[1200px] w-full mx-auto px-4 py-5 flex-1">
        <div className="grid lg:grid-cols-[minmax(0,1fr)_370px] gap-4 items-start">
          <section className="min-w-0">
            <div className={tab === "tunnel" ? "" : "hidden"}>
              <ClientPanel
                state={state} offer={offer}
                onCallP2P={() => void callP2P()}
                onAcceptAnswer={(a) => void acceptAnswerFromExit(a)}
                onCallWS={callWS} onStop={stop}
                initialAnswer={fragment.as === "answer" ? fragment.s : null}
              />
            </div>
            <div className={tab === "bridge" ? "" : "hidden"}>
              <BridgePanel
                state={state} answer={answer} served={role === "exit" ? stats.reqs : 0}
                onAcceptOffer={(o) => void acceptOffer(o)} onStop={stop}
                initialOffer={fragment.as === "exit" ? fragment.s : null}
                busy={exitBusy}
              />
            </div>
            <div className={tab === "repo" ? "" : "hidden"}><RepoPanel toast={toast} /></div>
            <div className={tab === "presets" ? "" : "hidden"}><PresetsPanel toast={toast} /></div>
            <div className={tab === "manual" ? "" : "hidden"}><ManualPanel /></div>
          </section>

          <aside className="flex flex-col gap-4 lg:sticky lg:top-[74px] print-hidden">
            <div className="panel p-4">
              <TunnelViz state={state} lastMs={stats.lastMs} />
              <div className="mt-2"><StatsRow stats={stats} role={role} tick={tick} /></div>
              <div className="mt-3">
                <p className="label mb-1.5">задержка канала</p>
                <Sparkline data={stats.latencies} />
              </div>
            </div>
            <LogFeed logs={logs} />
          </aside>
        </div>

        <div className="mt-4 print-hidden">
          <BrowserPanel online={online && role === "client"} request={(m, u) => linkRef.current!.request(m, u)} />
        </div>
      </main>

      {/* ── подвал ── */}
      <footer className="border-t border-line mt-6">
        <div className="max-w-[1200px] mx-auto px-4 py-3.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono text-[10px] text-ink3">
          <span className="text-ink2">КРОТ v0.9</span>
          <span>p2p: webrtc/dtls-srtp · e2ee</span>
          <span>реле: json over ws</span>
          <span>пресеты: vk-turn · csqtt · olcrtc</span>
          <span className="ml-auto hidden sm:inline">сигналинг — только между вашими устройствами</span>
        </div>
      </footer>

      {/* ── тосты ── */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 items-end">
        {toasts.map((t) => (
          <div key={t.id} className="toast chip border-mint-dim text-mint text-[12px] py-2.5 shadow-[0_10px_36px_-10px_rgba(0,0,0,0.7)]">
            <Icon d={I.check} size={13} /> {t.msg}
          </div>
        ))}
      </div>
    </div>
  );
}
