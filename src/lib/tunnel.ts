// Протокол туннеля КРОТа поверх строкового канала (RTCDataChannel или WebSocket-реле).
// Клиент шлёт req → выход исполняет fetch и возвращает res. То же реле-сообщение
// понимает любой совместимый сервер (см. пример node-relay в «Справке»).

export type TunnelRole = "client" | "exit";
export type LinkState = "idle" | "connecting" | "online" | "closed";

export interface ReqMsg { t: "req"; id: string; method: string; url: string; headers?: Record<string, string>; body?: string; }
export interface ResMsg {
  t: "res"; id: string; ok: boolean; status: number; statusText: string;
  headers: Record<string, string>; body: string; truncated: boolean;
  bytes: number; ms: number; note?: string;
}
export interface PingMsg { t: "ping"; id: string; }
export interface PongMsg { t: "pong"; id: string; }
export interface HelloMsg { t: "hello"; role: TunnelRole; ver: number; }
export interface WelcomeMsg { t: "welcome"; role: TunnelRole; }
export interface ByeMsg { t: "bye"; reason?: string; }
export type Msg = ReqMsg | ResMsg | PingMsg | PongMsg | HelloMsg | WelcomeMsg | ByeMsg;

export const PROTOCOL_VER = 1;
export const MAX_BODY = 1_200_000;

export interface LinkAdapter {
  send(s: string): void;
  close(): void;
}

export type LogLevel = "info" | "ok" | "warn" | "err";
export interface LogHook { (lvl: LogLevel, msg: string): void; }

export interface TunnelStats {
  state: LinkState;
  sent: number;
  recv: number;
  reqs: number;
  connectedAt: number | null;
  latencies: { t: number; ms: number }[];
  lastMs: number | null;
}

let seq = 0;
export const nextId = () => `${Date.now().toString(36)}-${(seq++).toString(36)}`;

interface Pending { resolve: (m: ResMsg | PongMsg) => void; timer: number; }

export class TunnelLink {
  readonly role: TunnelRole;
  private adapter: LinkAdapter;
  private pending = new Map<string, Pending>();
  private log: LogHook;
  private onStateChange: (s: LinkState) => void;
  private unwatch: (() => void) | null = null;
  stats: TunnelStats = { state: "idle", sent: 0, recv: 0, reqs: 0, connectedAt: null, latencies: [], lastMs: null };
  onRequest: ((m: ReqMsg) => void) | null = null;

  constructor(role: TunnelRole, adapter: LinkAdapter, log: LogHook, onStateChange: (s: LinkState) => void) {
    this.role = role;
    this.adapter = adapter;
    this.log = log;
    this.onStateChange = onStateChange;
    this.setState("connecting");
  }

  attachPeerWatcher(unwatch: () => void) { this.unwatch = unwatch; }

  private setState(s: LinkState) {
    if (this.stats.state === s) return;
    this.stats.state = s;
    if (s === "online") this.stats.connectedAt = Date.now();
    this.onStateChange(s);
  }

  private raw(s: string) {
    try {
      this.adapter.send(s);
      this.stats.sent += s.length;
    } catch (e) {
      this.log("err", "канал закрыт: " + (e as Error).message);
      this.shutdown("ошибка отправки");
    }
  }

  send(m: Msg) { this.raw(JSON.stringify(m)); }

  goOnline() {
    this.setState("online");
    this.send({ t: "hello", role: this.role, ver: PROTOCOL_VER });
  }

  handle(rawMsg: string) {
    this.stats.recv += rawMsg.length;
    let m: Msg;
    try { m = JSON.parse(rawMsg) as Msg; } catch { return; }
    switch (m.t) {
      case "hello":
        this.log("info", `рукопожатие: ${m.role === "exit" ? "выходной узел" : "клиент"}, протокол v${m.ver}`);
        this.send({ t: "welcome", role: this.role });
        this.setState("online");
        break;
      case "welcome":
        this.setState("online");
        break;
      case "ping":
        this.raw(JSON.stringify({ t: "pong", id: m.id } satisfies PongMsg));
        break;
      case "pong": {
        const p = this.pending.get(m.id);
        if (p) { window.clearTimeout(p.timer); this.pending.delete(m.id); p.resolve(m); }
        break;
      }
      case "req":
        this.stats.reqs++;
        if (this.onRequest) this.onRequest(m);
        break;
      case "res": {
        const p = this.pending.get(m.id);
        if (p) { window.clearTimeout(p.timer); this.pending.delete(m.id); p.resolve(m); }
        break;
      }
      case "bye":
        this.shutdown(m.reason ?? "вторая сторона отключилась");
        break;
    }
  }

  private wait(kind: "res" | "pong", id: string, timeoutMs: number): Promise<ResMsg | PongMsg> {
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(kind === "res" ? "выход не ответил за " + Math.round(timeoutMs / 1000) + " c" : "пинг потерян"));
      }, timeoutMs);
      this.pending.set(id, { resolve, timer });
    });
  }

  async request(method: string, url: string, headers?: Record<string, string>, body?: string, timeoutMs = 25000): Promise<ResMsg> {
    if (this.stats.state !== "online") throw new Error("туннель не поднят");
    const id = nextId();
    this.send({ t: "req", id, method, url, headers, body });
    const res = (await this.wait("res", id, timeoutMs)) as ResMsg;
    this.stats.reqs++;
    return res;
  }

  async ping(): Promise<number> {
    if (this.stats.state !== "online") throw new Error("туннель не поднят");
    const id = nextId();
    const t0 = performance.now();
    this.send({ t: "ping", id });
    await this.wait("pong", id, 8000);
    const ms = Math.max(1, Math.round(performance.now() - t0));
    this.stats.lastMs = ms;
    this.stats.latencies.push({ t: Date.now(), ms });
    if (this.stats.latencies.length > 90) this.stats.latencies.shift();
    return ms;
  }

  shutdown(reason?: string) {
    if (this.stats.state === "closed") return;
    try { this.send({ t: "bye", reason }); } catch { /* уже закрыт */ }
    this.setState("closed");
    for (const [, p] of this.pending) { window.clearTimeout(p.timer); }
    this.pending.clear();
    if (this.unwatch) this.unwatch();
    try { this.adapter.close(); } catch { /* noop */ }
    if (reason) this.log("warn", "туннель закрыт: " + reason);
  }
}

/* ── адаптеры ─────────────────────────────────────────────────── */

export function dataChannelAdapter(dc: RTCDataChannel, onOpen: () => void, onRaw: (s: string) => void, onClose: () => void): LinkAdapter {
  dc.onopen = () => onOpen();
  dc.onmessage = (e) => onRaw(typeof e.data === "string" ? e.data : "");
  dc.onclose = () => onClose();
  dc.onerror = () => onClose();
  return {
    send: (s) => dc.send(s),
    close: () => { try { dc.close(); } catch { /* noop */ } },
  };
}

export function webSocketAdapter(url: string, role: TunnelRole, onOpen: () => void, onRaw: (s: string) => void, onClose: (why: string) => void): { adapter: LinkAdapter; ws: WebSocket } {
  const ws = new WebSocket(url);
  ws.onopen = () => onOpen();
  ws.onmessage = (e) => onRaw(typeof e.data === "string" ? e.data : "");
  ws.onclose = (e) => onClose(`ws закрыт (код ${e.code})`);
  ws.onerror = () => onClose("ws ошибка соединения");
  return { adapter: { send: (s) => ws.send(s), close: () => ws.close() }, ws };
}

/* ── выходной узел: исполнение запросов ───────────────────────── */

export function makeExitHandler(sendRes: (m: ResMsg) => void, log: LogHook) {
  return async (m: ReqMsg) => {
    const t0 = performance.now();
    let res: ResMsg;
    try {
      const r = await fetch(m.url, {
        method: m.method,
        headers: m.headers && Object.keys(m.headers).length ? m.headers : undefined,
        body: m.body || undefined,
        redirect: "follow",
      });
      const text = await r.text();
      const truncated = text.length > MAX_BODY;
      const headers: Record<string, string> = {};
      r.headers.forEach((v, k) => { headers[k] = v; });
      res = {
        t: "res", id: m.id, ok: r.ok, status: r.status, statusText: r.statusText,
        headers, body: truncated ? text.slice(0, MAX_BODY) : text, truncated,
        bytes: text.length, ms: Math.round(performance.now() - t0),
        note: r.type === "opaque" ? "ответ без заголовков (no-cors)" : undefined,
      };
      log("ok", `выход → ${m.method} ${shortUrl(m.url)} · ${r.status} · ${fmtBytes(text.length)}`);
    } catch (err) {
      // Повтор без CORS-заголовков: тело не прочитать, но факт доступности докажем.
      try {
        await fetch(m.url, { method: "GET", mode: "no-cors" });
        res = {
          t: "res", id: m.id, ok: true, status: 0, statusText: "reached (opaque)",
          headers: {}, body: `Хост доступен, но браузер выхода не может прочитать тело из-за CORS-политики сайта.\nОтвет дошёл за ${Math.round(performance.now() - t0)} мс.\nНативные клиенты (proxy-turn-vk-android, csqtt) читают тело без этого ограничения.`,
          truncated: false, bytes: 0, ms: Math.round(performance.now() - t0), note: "opaque / no-cors",
        };
        log("warn", `выход → ${shortUrl(m.url)} · хост доступен, тело скрыто CORS`);
      } catch {
        res = {
          t: "res", id: m.id, ok: false, status: 0, statusText: "unreachable",
          headers: {}, body: `Не удалось достичь хост даже напрямую: ${(err as Error).message}`,
          truncated: false, bytes: 0, ms: Math.round(performance.now() - t0),
        };
        log("err", `выход → ${shortUrl(m.url)} · хост недоступен`);
      }
    }
    sendRes(res);
  };
}

export function shortUrl(u: string) {
  try { const p = new URL(u); return p.host + (p.pathname !== "/" ? p.pathname.slice(0, 30) : ""); }
  catch { return u.slice(0, 42); }
}

export function fmtBytes(n: number) {
  if (n < 1024) return `${n} Б`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} КБ`;
  return `${(n / 1024 / 1024).toFixed(2)} МБ`;
}

export function fmtUptime(ms: number) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  const pad = (x: number) => String(x).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(ss)}` : `${pad(m)}:${pad(ss)}`;
}
