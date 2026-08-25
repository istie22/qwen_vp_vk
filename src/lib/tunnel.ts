/* ── протокол и ссылка туннеля КРОТ ─────────────────────────── */

export type TunnelRole = "client" | "exit";
export type LinkState = "idle" | "connecting" | "online" | "closed";
export type LogLevel = "info" | "ok" | "warn" | "err";
export type LogFn = (lvl: LogLevel, msg: string) => void;

export interface ReqMsg { t: "req"; id: number; method: string; url: string }
export interface ResMsg {
  t: "res"; id: number; ok: boolean; status: number;
  headers: Record<string, string>; body: string; bytes: number; ms: number;
  note?: string; truncated?: boolean;
}
export interface PingMsg { t: "ping"; id: number }
export interface PongMsg { t: "pong"; id: number }
export interface HelloMsg { t: "hello"; role: TunnelRole }
export interface WelcomeMsg { t: "welcome"; role: TunnelRole }
export interface ByeMsg { t: "bye"; reason: string }
export type TunnelMsg = ReqMsg | ResMsg | PingMsg | PongMsg | HelloMsg | WelcomeMsg | ByeMsg;

export interface TunnelStats {
  state: LinkState;
  sent: number;
  recv: number;
  reqs: number;
  connectedAt: number | null;
  latencies: number[];
  lastMs: number | null;
}

export interface Adapter { send(raw: string): void }

const MAX_BODY = 1_200_000; // тело ответа обрезается на 1.2 МБ
const REQ_TIMEOUT = 20_000;

export class TunnelLink {
  readonly role: TunnelRole;
  stats: TunnelStats = {
    state: "idle", sent: 0, recv: 0, reqs: 0, connectedAt: null, latencies: [], lastMs: null,
  };
  onRequest: ((m: ReqMsg) => void) | null = null;

  private adapter: Adapter;
  private log: LogFn;
  private onState: (s: LinkState) => void;
  private nextId = 1;
  private pending = new Map<number, { resolve: (r: ResMsg) => void; timer: number }>();
  private pongTimes = new Map<number, number>();
  private pingResolvers = new Map<number, (ms: number) => void>();
  private stopPeerWatcher: (() => void) | null = null;

  constructor(role: TunnelRole, adapter: Adapter, log: LogFn, onState: (s: LinkState) => void) {
    this.role = role;
    this.adapter = adapter;
    this.log = log;
    this.onState = onState;
  }

  attachPeerWatcher(stop: () => void) { this.stopPeerWatcher = stop; }

  goOnline() {
    if (this.stats.state === "online") return;
    this.stats.connectedAt = Date.now();
    this.setState("online");
    this.log("ok", this.role === "client" ? "канал данных открыт" : "клиент подключился к выходу");
  }

  private setState(s: LinkState) {
    this.stats.state = s;
    this.onState(s);
  }

  send(m: TunnelMsg) {
    if (this.stats.state === "closed") return;
    this.adapter.send(JSON.stringify(m));
    this.stats.sent++;
  }

  handle(raw: string) {
    let m: TunnelMsg;
    try { m = JSON.parse(raw) as TunnelMsg; } catch { return; }
    this.stats.recv++;
    switch (m.t) {
      case "hello":
        this.log("info", `рукопожатие: напарник — ${m.role === "client" ? "клиент" : "выход"}`);
        break;
      case "welcome":
        break;
      case "req":
        this.stats.reqs++;
        this.onRequest?.(m);
        break;
      case "res": {
        const p = this.pending.get(m.id);
        if (p) { window.clearTimeout(p.timer); this.pending.delete(m.id); p.resolve(m); }
        break;
      }
      case "ping":
        this.send({ t: "pong", id: m.id });
        break;
      case "pong": {
        const t0 = this.pongTimes.get(m.id);
        if (t0 != null) {
          const ms = Math.max(1, Math.round(performance.now() - t0));
          this.pongTimes.delete(m.id);
          this.stats.lastMs = ms;
          this.stats.latencies = [...this.stats.latencies.slice(-39), ms];
          const r = this.pingResolvers.get(m.id);
          if (r) { this.pingResolvers.delete(m.id); r(ms); }
        }
        break;
      }
      case "bye":
        this.shutdown(`напарник ушёл: ${m.reason}`);
        break;
    }
  }

  /** запрос через туннель: exit исполняет fetch со своей стороны */
  request(method: string, url: string): Promise<ResMsg> {
    if (this.stats.state !== "online") return Promise.reject(new Error("туннель не поднят"));
    const id = this.nextId++;
    this.send({ t: "req", id, method, url });
    this.log("info", `→ ${method} ${shortUrl(url)}`);
    return new Promise<ResMsg>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        this.pending.delete(id);
        reject(new Error("выход не ответил за 20 с"));
      }, REQ_TIMEOUT);
      this.pending.set(id, { resolve, timer });
    });
  }

  /** пинг: возвращает RTT в мс, обновляет спарклайн */
  ping(): Promise<number> {
    if (this.stats.state !== "online") return Promise.reject(new Error("туннель не поднят"));
    const id = this.nextId++;
    this.pongTimes.set(id, performance.now());
    this.send({ t: "ping", id });
    return new Promise<number>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        this.pingResolvers.delete(id);
        reject(new Error("пинг не вернулся за 5 с"));
      }, 5000);
      this.pingResolvers.set(id, (ms) => { window.clearTimeout(timer); resolve(ms); });
    });
  }

  shutdown(reason: string) {
    if (this.stats.state === "closed") return;
    try { this.adapter.send(JSON.stringify({ t: "bye", reason } satisfies ByeMsg)); } catch { /* канал уже мёртв */ }
    this.stopPeerWatcher?.();
    for (const [, p] of this.pending) window.clearTimeout(p.timer);
    this.pending.clear();
    this.setState("closed");
    this.log("warn", `туннель закрыт: ${reason}`);
  }
}

/* ── адаптеры: DataChannel и WebSocket ──────────────────────── */

export function dataChannelAdapter(
  channel: RTCDataChannel,
  goOnline: () => void,
  onRaw: (raw: string) => void,
  onClose: () => void,
): Adapter {
  channel.onopen = () => goOnline();
  channel.onmessage = (e) => { if (typeof e.data === "string") onRaw(e.data); };
  channel.onclose = () => onClose();
  channel.onerror = () => onClose();
  return {
    send(raw) { if (channel.readyState === "open") channel.send(raw); },
  };
}

export function webSocketAdapter(
  url: string,
  role: TunnelRole,
  goOnline: () => void,
  onRaw: (raw: string) => void,
  onFail: (why: string) => void,
): { adapter: Adapter; ws: WebSocket } {
  const ws = new WebSocket(url);
  let opened = false;
  ws.onopen = () => {
    opened = true;
    ws.send(JSON.stringify({ t: "hello", role } satisfies HelloMsg));
    goOnline();
  };
  ws.onmessage = (e) => {
    let m: TunnelMsg;
    try { m = JSON.parse(String(e.data)) as TunnelMsg; } catch { return; }
    if (m.t === "hello") {
      ws.send(JSON.stringify({ t: "welcome", role } satisfies WelcomeMsg));
      return;
    }
    if (m.t !== "welcome") onRaw(String(e.data));
  };
  ws.onclose = () => onFail(opened ? "соединение с реле закрыто" : "реле не приняло соединение");
  ws.onerror = () => onFail("ошибка ws-соединения: проверьте адрес и wss");
  return {
    adapter: { send: (raw) => { if (ws.readyState === WebSocket.OPEN) ws.send(raw); } },
    ws,
  };
}

/* ── выходной узел: исполнение запросов ─────────────────────── */

async function execute(m: ReqMsg): Promise<Omit<ResMsg, "t" | "id">> {
  const t0 = performance.now();
  try {
    const resp = await fetch(m.url, { method: m.method, redirect: "follow" });
    const buf = await resp.arrayBuffer();
    const bytes = buf.byteLength;
    const truncated = bytes > MAX_BODY;
    const text = new TextDecoder("utf-8", { fatal: false }).decode(truncated ? buf.slice(0, MAX_BODY) : buf);
    const headers: Record<string, string> = {};
    resp.headers.forEach((v, k) => { headers[k] = v; });
    return {
      ok: resp.ok, status: resp.status, headers,
      body: m.method === "HEAD" ? "" : text,
      bytes, ms: Math.round(performance.now() - t0),
      truncated: truncated || undefined,
    };
  } catch {
    /* CORS/сеть: пробуем доказать доступность непрозрачным запросом */
    try {
      const resp = await fetch(m.url, { method: m.method, mode: "no-cors" });
      return {
        ok: resp.type !== "error", status: 0, headers: {}, body: "", bytes: 0,
        ms: Math.round(performance.now() - t0), note: "opaque · CORS закрыл чтение",
      };
    } catch (e) {
      return {
        ok: false, status: 0, headers: {}, body: "", bytes: 0,
        ms: Math.round(performance.now() - t0), note: `недоступно: ${(e as Error).message}`,
      };
    }
  }
}

export function makeExitHandler(send: (m: TunnelMsg) => void, log: LogFn): (m: ReqMsg) => void {
  return (m) => {
    log("info", `⚡ ${m.method} ${shortUrl(m.url)}`);
    execute(m)
      .then((res) => send({ ...res, t: "res", id: m.id }))
      .catch((e: Error) => {
        log("err", `сбой исполнения: ${e.message}`);
        send({ t: "res", id: m.id, ok: false, status: 0, headers: {}, body: "", bytes: 0, ms: 0, note: e.message });
      });
  };
}

/* ── форматирование ─────────────────────────────────────────── */

export function fmtBytes(n: number): string {
  if (n < 1024) return `${n} Б`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} КБ`;
  return `${(n / 1024 / 1024).toFixed(2)} МБ`;
}

export function shortUrl(u: string): string {
  try {
    const x = new URL(u);
    const path = x.pathname.length > 24 ? x.pathname.slice(0, 22) + "…" : x.pathname;
    return x.host + (path === "/" ? "" : path);
  } catch { return u; }
}

export function fmtUptime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(sec).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
