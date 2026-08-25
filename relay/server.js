#!/usr/bin/env node
/**
 * krot-relay — транзитное реле протокола КРОТ (JSON over WebSocket).
 *
 * Без состояния: хранит только пары room -> [client, exit].
 * Тела запросов пересылаются «как есть» и НЕ логируются.
 *
 * Запуск:   npm install && npm start        (node >= 18)
 * Конфиг:   PORT (8787) · MAX_ROOMS (256) · IDLE_TIMEOUT_MS (3 600 000)
 * Клиент:   wss://ваш-домен/tunnel?room=<уникальное-имя-комнаты>
 */
import { WebSocketServer } from "ws";

const PORT = Number(process.env.PORT ?? 8787);
const WS_PATH = process.env.WS_PATH ?? "/tunnel";
const MAX_ROOMS = Number(process.env.MAX_ROOMS ?? 256);
const IDLE_TIMEOUT_MS = Number(process.env.IDLE_TIMEOUT_MS ?? 3_600_000);

const wss = new WebSocketServer({
  port: PORT,
  path: WS_PATH,
  maxPayload: 4 * 1024 * 1024, // фрейм до 4 МБ (ответы обрезаются клиентом на 1.2 МБ)
});

/** @type {Map<string, { sockets: Set<import("ws").WebSocket>, touched: number }>} */
const rooms = new Map();

/* уборка комнат, простаивающих дольше таймаута */
const sweep = setInterval(() => {
  const now = Date.now();
  for (const [room, rec] of rooms) {
    if (now - rec.touched > IDLE_TIMEOUT_MS) {
      rec.sockets.forEach((s) => s.close(1000, "idle timeout"));
      rooms.delete(room);
      console.log("[gc] комната " + room + " убрана по таймауту");
    }
  }
}, 60_000);
sweep.unref?.();

wss.on("connection", (ws, req) => {
  const room = new URL(req.url, "http://x").searchParams.get("room") ?? "default";

  if (rooms.size >= MAX_ROOMS && !rooms.has(room)) {
    ws.close(1013, "relay full");
    return;
  }

  const rec = rooms.get(room) ?? { sockets: new Set(), touched: Date.now() };
  rec.sockets.add(ws);
  rec.touched = Date.now();
  rooms.set(room, rec);
  console.log("[+] комната " + room + ": сокетов " + rec.sockets.size);

  ws.on("message", (raw) => {
    rec.touched = Date.now();
    let msg;
    try { msg = JSON.parse(raw); } catch { return; } // мусор молча отбрасываем

    const others = [...rec.sockets].filter((s) => s !== ws && s.readyState === 1);

    if (msg.t === "hello") {
      // рукопожатие: подтверждаем роль только внутри пары, наружу не уходит
      if (others.length > 0) {
        ws.send(JSON.stringify({ t: "welcome", role: msg.role === "client" ? "exit" : "client" }));
      }
      return;
    }
    if (msg.t !== "welcome") {
      others.forEach((s) => s.send(raw)); // req / res / ping / pong / bye
    }
  });

  const drop = () => {
    if (!rec.sockets.has(ws)) return;
    rec.sockets.delete(ws);
    if (rec.sockets.size === 0) rooms.delete(room);
    for (const s of rec.sockets) {
      try { s.send(JSON.stringify({ t: "bye", reason: "напарник ушёл" })); } catch { /* уже закрыт */ }
    }
    console.log("[-] комната " + room + ": сокетов " + rec.sockets.size);
  };
  ws.on("close", drop);
  ws.on("error", drop);
});

process.on("SIGTERM", () => {
  clearInterval(sweep);
  wss.close(() => process.exit(0));
});

console.log("krot-relay v0.9.0 · ws://0.0.0.0:" + PORT + WS_PATH + "?room=<имя> · макс. комнат: " + MAX_ROOMS);
