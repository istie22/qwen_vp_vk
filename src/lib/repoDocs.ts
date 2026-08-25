/* ── содержимое файлов репозитория (единый источник для вкладки «Файлы») ──
   Эти же тексты лежат в корне проекта: README.md, LICENSE, relay/, docs/,
   examples/, scripts/. Вкладка «Файлы» показывает их и отдаёт на скачивание. */

export interface RepoFile { name: string; lang: string; note: string; content: string }
export interface RepoGroup { dir: string; files: RepoFile[] }

const README = `# КРОТ — туннель через транспорты белого списка

[![License: MIT](https://img.shields.io/badge/License-MIT-4ee6a0.svg)](./LICENSE)
![node ≥ 18](https://img.shields.io/badge/node-%3E%3D18-ffb224.svg)
![transport: webrtc · mqtt · turn](https://img.shields.io/badge/transport-webrtc%C2%B7mqtt%C2%B7turn-59d8e6.svg)

Зашифрованный туннель, который провозит трафик сквозь фильтры «белого списка»,
маскируясь под штатный трафик разрешённых сервисов: **VK TURN / WebRTC, Max,
Wildberries-CDN, MQTT-телеметрию**. Веб-клиент поднимает мост из двух браузеров
за 30 секунд без единого сервера; для продакшена — готовые конфиги нативных
транспортов ([proxy-turn-vk-android](https://github.com/amurcanov/proxy-turn-vk-android),
[csqtt](https://github.com/amurcanov/csqtt), [olcrtc](https://github.com/openlibrecommunity/olcrtc))
и автономное WS-реле на ~100 строк Node.js.

\`\`\`
[закрытая сеть] ──DTLS/MQTT/TLS-нора──> [белый домен:443] ──> [выход] ──> мировой интернет
\`\`\`

## Возможности

- **P2P-мост из браузера**: WebRTC DataChannel (DTLS-SRTP, сквозное шифрование),
  сигналинг одной строкой — копирование, QR-код или ссылка \`#s=…&as=exit\`
- **Выходной узел «Мост»**: исполняет HTTP-запросы на свободной стороне,
  возвращает статус/заголовки/тело; консоль запросов с журналом
- **WS-реле** для глухих NAT + готовый сервер [\`relay/\`](./relay) (systemd, nginx-TLS)
- **Телеметрия**: задержка (пинг 2.5 с, спарклайн), счётчики трафика, живой журнал
- **Пресеты**: генератор конфигов нативных транспортов с импортом в клиенты
- **Документация**: руководства пользователя и администратора, печать в PDF

## Быстрый старт

\`\`\`bash
npm install
npm run dev        # веб-клиент: http://localhost:5173
\`\`\`

1. Вкладка **Туннель** → «Создать вызов» → передайте строку \`CALL\` на вторую машину.
2. Вкладка **Мост** → вставьте \`CALL\` → «Принять выход» → верните \`ANSWER\`.
3. Клиент: «Принять ответ» → статус **В ЭФИРЕ** → консоль запросов активна.

Подробности — [\`docs/user-guide.md\`](./docs/user-guide.md) и вкладка «Руководство».

## Структура репозитория

\`\`\`
├── src/                    # веб-клиент (React 18 + Vite + Tailwind v4)
│   ├── lib/                #   webrtc.ts · tunnel.ts (протокол) · presets.ts
│   └── components/         #   туннель, мост, консоль, пресеты, телеметрия, руководство, файлы
├── relay/                  # автономное WS-реле: server.js, systemd, nginx
├── docs/                   # user-guide.md · admin-guide.md
├── examples/               # конфиги: vk-turn, csqtt, mosquitto, olcrtc
├── scripts/                # setup.sh (развёртывание) · watchdog.sh (cron)
├── SECURITY.md             # модель угроз, сообщение об уязвимостях
└── CHANGELOG.md
\`\`\`

## Реле для продакшена

\`\`\`bash
sudo bash scripts/setup.sh          # копирует, ставит зависимости, включает systemd
# клиент подключается: wss://ваш-домен/tunnel?room=уникальное-имя
\`\`\`

Без состояния, ~15 МБ RAM / 100 пар, TLS через nginx ([конфиг](./relay/nginx.conf.example)),
надзор — [\`scripts/watchdog.sh\`](./scripts/watchdog.sh) в cron. Подробнее:
[\`relay/README.md\`](./relay/README.md), [\`docs/admin-guide.md\`](./docs/admin-guide.md).

## Нативные транспорты

| клиент | транспорт | маскировка |
|---|---|---|
| [proxy-turn-vk-android](https://github.com/amurcanov/proxy-turn-vk-android) | TURN/TLS 443 | медиа-поток VK |
| [csqtt](https://github.com/amurcanov/csqtt) | MQTT-TLS 8883 | IoT-телеметрия |
| [olcrtc](https://github.com/openlibrecommunity/olcrtc) | WebRTC + свой сигналинг | медиа-звонок |

Примеры конфигов — [\`examples/\`](./examples); вкладка «Пресеты» генерирует их из ваших полей.

## Документация

- [Руководство пользователя](./docs/user-guide.md) — старт, транспорты, смартфон, FAQ, траблшутинг
- [Руководство администратора](./docs/admin-guide.md) — протокол, реле, TURN, мониторинг, ранбук
- [Политика безопасности](./SECURITY.md) · [История версий](./CHANGELOG.md)

## Безопасность

DataChannel защищён DTLS-SRTP: ключи не покидают устройства, посредники видят шифротекст.
Реле — транзит в TLS (\`wss\`), тела запросов не логируются. Доверяйте своему выходному узлу:
он видит адреса запросов. Не принимайте offer-ссылки от незнакомцев.

## Лицензия и дисклеймер

[MIT](./LICENSE) © 2026 istie22. КРОТ — инструмент доступа к информации на собственных
устройствах; ответственность за применение несёт оператор.
`;

const GITIGNORE = `# зависимости и сборка
node_modules/
dist/
build/

# секреты и окружения
.env
.env.*
*.pem
*.key
*.crt

# журналы и ОС
*.log
npm-debug.log*
.DS_Store
Thumbs.db

# редакторы
.idea/
.vscode/
*.swp
`;

const CHANGELOG = `# Changelog — КРОТ

Формат: [Keep a Changelog](https://keepachangelog.com/ru/), версии: [SemVer](https://semver.org/lang/ru/).

## [Unreleased]
- watchdog-скрипт \`scripts/watchdog.sh\` для cron-надзора за реле

## [0.9.0] — 2026-02
### Добавлено
- Веб-клиент (React + Vite): P2P-туннель WebRTC с обменом сигналингом через строки/QR/ссылки
- Режим WS-реле для глухих NAT; встроенное реле \`relay/server.js\` (node ≥ 18, без состояния)
- Выходной узел «Мост» с исполнением HTTP-запросов на свободной стороне
- Консоль запросов: GET/POST/HEAD через туннель, журнал, обработка opaque-ответов (CORS)
- Телеметрия: задержка (спарклайн, пинг 2.5 с), счётчики трафика и запросов, журнал
- Пресеты нативных транспортов с генерацией конфигов: proxy-turn-vk-android, csqtt, olcrtc
- Вкладка «Файлы»: дерево репозитория, просмотр исходников, команды публикации
- Руководства пользователя и администратора (в приложении + \`docs/\`, печать в PDF)
- MIT-лицензия, SECURITY.md, скрипты развёртывания и примеры конфигов
`;

const SECURITY = `# Политика безопасности — КРОТ

## Сообщение об уязвимостях
Не открывайте публичный issue. Напишите автору репозитория (**istie22**) личным сообщением
с описанием, шагами воспроизведения и версией. Ответ — в течение 72 часов, фикс — в ближайшем
патч-релизе с упоминанием исследователя (по желанию).

## Модель угроз (кратко)
- **DataChannel (P2P)** — сквозное шифрование DTLS-SRTP; ключи не покидают браузеры.
  Посредники видят только шифротекст и ICE-метаданные.
- **WS-реле** — транзит в пределах TLS-сессии: оператор реле видит JSON (адреса запросов),
  но не ключи. Поэтому: только \`wss\`, только доверенный relay, уникальные имена комнат.
- **Выходной узел** — доверенная сторона: видит целевые адреса запросов. Не принимайте
  offer-ссылки от незнакомцев и не запускайте чужие конфиги вслепую.

## Практики проекта
- тела \`req/res\` не логируются ни в веб-клиенте, ни в реле;
- клиент ограничивает частоту запросов (~10/с) против злоупотреблений;
- релизы подписываются тегом версии; зависимости — \`npm audit\` перед каждым релизом;
- секреты (\`.env\`, ключи, сертификаты) исключены \`.gitignore\` и не попадают в историю.

## Ответственное использование
КРОТ — инструмент доступа к информации на собственных устройствах.
Ответственность за применение в конкретной юрисдикции несёт оператор.
`;

const RELAY_SERVER = `#!/usr/bin/env node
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
`;

const RELAY_PKG = `{
  "name": "krot-relay",
  "version": "0.9.0",
  "private": true,
  "type": "module",
  "description": "Транзитное WS-реле протокола КРОТ (JSON over WebSocket, без состояния)",
  "main": "server.js",
  "scripts": {
    "start": "node server.js"
  },
  "engines": {
    "node": ">=18"
  },
  "dependencies": {
    "ws": "^8.18.0"
  }
}
`;

const RELAY_README = `# krot-relay

Транзитное WebSocket-реле протокола КРОТ. Без состояния: держит пары
\`room -> [client, exit]\` и пересылает JSON-фреймы (\`req/res/ping/pong/bye\`),
рукопожатие \`hello/welcome\` замыкает внутри пары. Тела запросов не логируются.

## Запуск

\`\`\`bash
cd relay
npm install
npm start
# krot-relay v0.9.0 · ws://0.0.0.0:8787/tunnel?room=<имя>
\`\`\`

## Переменные окружения

| переменная        | по умолчанию | назначение                          |
|-------------------|--------------|-------------------------------------|
| \`PORT\`            | \`8787\`       | TCP-порт                            |
| \`WS_PATH\`         | \`/tunnel\`    | путь эндпоинта                      |
| \`MAX_ROOMS\`       | \`256\`        | лимит одновременных комнат          |
| \`IDLE_TIMEOUT_MS\` | \`3600000\`    | уборка простаивающих комнат, мс     |

## Продакшен

1. **systemd**: \`sudo cp krot-relay.service /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now krot-relay\`
   (поправьте путь к \`server.js\` в юните).
2. **TLS**: nginx-конфиг из \`nginx.conf.example\` — обязательно \`wss\`, домен из белого списка,
   \`proxy_read_timeout 3600s\` для длинных сессий.
3. **Надзор**: cron-задача \`scripts/watchdog.sh\` из корня репозитория.

Клиент подключается адресом \`wss://relay.example.com/tunnel?room=нора-42\` —
вкладка «Туннель» → транспорт «WS-реле» в веб-клиенте.
`;

const RELAY_SERVICE = `# /etc/systemd/system/krot-relay.service
# sudo systemctl daemon-reload && sudo systemctl enable --now krot-relay

[Unit]
Description=KROT WS relay (туннель через транспорты белого списка)
Documentation=https://github.com/istie22/qwen_vp_vk
After=network.target

[Service]
Type=simple
User=krot
WorkingDirectory=/opt/krot/relay
ExecStart=/usr/bin/node /opt/krot/relay/server.js
Restart=always
RestartSec=3
Environment=NODE_ENV=production
Environment=PORT=8787
Environment=MAX_ROOMS=256

# минимальная изоляция
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true

[Install]
WantedBy=multi-user.target
`;

const RELAY_NGINX = `# /etc/nginx/conf.d/krot-relay.conf
# TLS-терминация поверх krot-relay: клиент ходит по wss://relay.example.com/tunnel
server {
    listen 443 ssl;
    http2 on;
    server_name relay.example.com;          # домен из белого списка

    ssl_certificate     /etc/ssl/relay.crt;
    ssl_certificate_key /etc/ssl/relay.key;
    ssl_protocols       TLSv1.2 TLSv1.3;

    # длинный аплоад фреймов (до 4 МБ)
    client_max_body_size 8m;

    location /tunnel {
        proxy_pass http://127.0.0.1:8787;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_read_timeout 3600s;           # держим длинные WS-сессии
        proxy_send_timeout 3600s;
    }

    # healthcheck для watchdog / балансировщика
    location = /healthz {
        return 200 "ok\\n";
        add_header Content-Type text/plain;
    }
}
`;

const DOCS_USER = `# Руководство пользователя — КРОТ

КРОТ поднимает зашифрованный туннель между двумя вашими устройствами:
**клиентом** (там, где интернета нет или он фильтруется) и **выходом**
(любая машина со свободным доступом). Трафик едет «в норе» — внутри потока,
который белые списки обязаны пропускать (WebRTC/TURN, MQTT, TLS 443).

> Полная интерактивная версия этого руководства — вкладка «Руководство» в веб-клиенте.

## Быстрый старт (P2P, 30 секунд)

Вам нужны два браузера и один канал передачи короткой строки (мессенджер, QR, AirDrop).

1. **Клиент** — вкладка «Туннель», транспорт «P2P WebRTC», кнопка **«Создать вызов»**.
   Появится строка \`CALL\` (~1–2 КБ) и QR-код.
2. Передайте строку на выход: кнопки **Копировать / QR / Ссылка**.
   Ссылка вида \`…#s=…&as=exit\` сразу открывает на выходе вкладку «Мост».
3. **Выход** — вкладка «Мост»: вставьте строку → **«Принять выход»**. Появится \`ANSWER\`.
4. Верните \`ANSWER\` клиенту (кнопка «Ответ-ссылка» делает это ссылкой) →
   **«Принять ответ»**. Через 2–10 секунд статус **В ЭФИРЕ**.
5. Консоль запросов внизу активна: любой URL уйдёт к выходу и вернётся ответом.

## Транспорты

| транспорт | когда выбирать | шифрование | ограничения |
|---|---|---|---|
| P2P WebRTC | оба устройства в интернете | DTLS-SRTP, сквозное | глухой NAT без TURN |
| Ссылка \`#s=…\` | передача на смартфон | то же P2P | длинный URL — лучше QR |
| WS-реле | жёсткий NAT, корпоративный FW | TLS до реле (\`wss\`) | только доверенный relay |

Адрес реле: \`wss://relay.example.com/tunnel?room=уникальное-имя\` (развёртывание —
[admin-guide.md](./admin-guide.md)).

## Консоль запросов

- Методы \`GET / POST / HEAD\`; схема \`https://\` подставляется сама; \`Enter\` — отправить.
- Быстрые цели: \`httpbin.org/ip\` (IP выхода), \`api.github.com/rate_limit\` (живой JSON).
- Статус \`opq\` (opaque) — сайт закрыл чтение CORS: **хост доступен**, тело не прочитать.
  Это ограничение браузера, не туннеля; сокет-доступ дают нативные клиенты (пресеты).
- Журнал: последние 12 запросов хранятся локально, клик — открыть ответ заново.

## Выход со смартфона

1. Откройте **ссылку вызова** (Chrome/Safari) — вкладка «Мост» подставится сама.
2. Запретите усыпление браузера (Android: Батарея → без ограничений; iOS: не сворачивайте Safari).
3. Держите экран включённым на время сессии.
4. Верните \`ANSWER\` кнопкой «Ответ-ссылка».

Строка \`CALL\` остаётся валидной, пока вы не нажали «Разорвать» — повторное принятие
\`ANSWER\` после обрыва занимает ~10 секунд.

## Вопросы и ответы

- **Безопасно?** Да: DTLS-SRTP, ключи не покидают устройства. Доверяйте своему выходному
  узлу (он видит адреса запросов) и не принимайте offer-ссылки от незнакомцев.
- **Что в строках CALL/ANSWER?** Только SDP + ICE-кандидаты. Трафика и ключей там нет.
- **Без интернета вообще?** Работает в пределах одной сети по локальным ICE-кандидатам
  (общий Wi-Fi) — резервный канал между своими устройствами.
- **Сколько живёт?** Пока открыты обе вкладки; пинг каждые 2.5 с держит канал.

## Устранение сбоев

| симптом | причина | действие |
|---|---|---|
| вызов есть, эфира нет | глухой NAT, UDP закрыт | перейти на WS-реле / свой TURN |
| «битый offer/ответ» | строка повреждена | пересоздать вызов, передать целиком (QR) |
| \`opq\` при живом канале | CORS сайта | норма; для тела — нативный клиент |
| рвётся через 1–3 мин | ОС усыпила вкладку | запрет оптимизации батареи, экран вкл |
| задержка > 300 мс | далёкий выход | сменить регион выхода/реле |
| ws-ошибка 1006 | реле недоступно | проверить адрес, \`?room=\`, TLS-сертификат |
`;

const DOCS_ADMIN = `# Руководство администратора — КРОТ

## Архитектура и протокол

Роли: \`client\` (инициирует запросы) · \`exit\` (исполняет со свободной стороны) ·
\`relay\` (опциональный транзит, содержимое не интерпретирует).
Фрейминг: один JSON-объект = одно сообщение DataChannel/WS. Тело ответа обрезается
на 1.2 МБ, таймаут запроса 20 с, пинг каждые 2.5 с.

| \`t\` | направление | payload | назначение |
|---|---|---|---|
| \`hello\` | C→E | \`role\` | рукопожатие |
| \`welcome\` | E→C | \`role\` | подтверждение пары |
| \`req\` | C→E | \`id, method, url\` | запрос на исполнение |
| \`res\` | E→C | \`id, ok, status, headers, body, bytes, ms, note, truncated\` | ответ; \`status:0\` = opaque |
| \`ping/pong\` | C⇄E | \`id\` | RTT |
| \`bye\` | обе | \`reason\` | корректный разрыв |

Шифрование: DataChannel — DTLS-SRTP (ключи на устройствах, посредник видит шифротекст);
WS-реле — TLS до реле (оператор реле видит JSON ⇒ только \`wss\` и доверенный relay).

## WS-реле

Готовый сервер — \`relay/server.js\` (node ≥ 18, единственная зависимость \`ws\`,
без состояния). Развёртывание:

\`\`\`bash
cd relay && npm install && npm start
# systemd: cp krot-relay.service /etc/systemd/system/ && systemctl enable --now krot-relay
# TLS: relay/nginx.conf.example → /etc/nginx/conf.d/krot-relay.conf (proxy_read_timeout 3600s!)
\`\`\`

Нормы: ~15 МБ RAM / 100 пар; трафик пары 1 КБ/с (простой) — до ~1 МБ/с под нагрузкой;
комнаты ≥ 12 символов (имя = пароль канала); **тела req/res не логируются**.

## Свой TURN (coturn)

Для клиентов за глухим NAT: coturn на домене из белого списка, только TURNS (5349, TCP),
короткоживущие креды. Сервер прописывается в \`src/lib/webrtc.ts\` → \`STUN_CONF\`.

## Нативные транспорты (продакшен)

| клиент | транспорт | сильная сторона | проверка |
|---|---|---|---|
| proxy-turn-vk-android | TURN/TLS 443, SNI \`vk\` | маскировка под медиа VK | 2ip.ru → IP выхода |
| csqtt | MQTT-TLS 8883 | IoT-белые списки | \`mosquitto_sub\` на топике \`out\` |
| olcrtc | WebRTC, свой сигналинг | полный контроль инфраструктуры | \`journalctl -u olcrtc\` |

Примеры конфигов — \`examples/\`; веб-клиент (вкладка «Пресеты») генерирует их
автоматически из ваших полей.

## Мониторинг

| метрика | норма | тревога |
|---|---|---|
| RTT пинга p50 | < 150 мс | > 400 мс 5 мин |
| доля ошибок \`res.ok=false\` | < 2 % | > 10 % — проверить выход |
| потери пингов | < 1 % | > 5 % за 3 мин |
| uptime реле | > 99.5 % | рестарт > 1/час |

Watchdog: \`scripts/watchdog.sh\` в cron (\`*/1 * * * *\`) — рестарт реле при молчащем порте.

## Чек-лист безопасности

- только \`wss\` / TLS 1.2+ на реле и TURN;
- уникальные комнаты и AES-ключи на каждую сессию;
- выходной узел — только доверенное устройство;
- тела \`req/res\` не логируются нигде;
- rate-limit клиента (~10 req/с);
- TURN-креды с TTL, ротация ежемесячно;
- SNI-домены маскировки реально белые в целевой сети;
- резервный транспорт развёрнут **до** того, как понадобится.

## Ранбук

| инцидент | диагностика | действия (цель — 5 минут) |
|---|---|---|
| выход отвалился | журнал: «напарник ушёл» | перезапустить вкладку выхода; клиент принимает ANSWER заново |
| реле лежит | 502 / ws 1006 у всех | \`systemctl restart krot-relay\`; порт 8787, лимиты conntrack |
| выросла задержка | спарклайн > 300 мс | сменить регион; проверить coturn; откатить правки nginx |
| SNI-домен исключили из белого | массовые обрывы | зеркало на запасном домене; новые \`sni\` в конфигах |
| подозрение на компрометацию | чужие пары в логах | убить комнату, сменить имена/ключи |

Правило двух каналов: у каждого клиента всегда настроен запасной транспорт
(P2P ⇄ relay ⇄ csqtt) — переключение в одну строку конфига.
`;

const EX_VKTURN = `# krot-vk-turn.conf
# Конфиг транспорта VK-TURN для proxy-turn-vk-android (Android).
# Импорт: приложение → Settings → Import → выбрать этот файл.
# Генерируется автоматически во вкладке «Пресеты» веб-клиента КРОТ.
{
  "transport": "vk-turn",
  "turn": "turns:turn.vk-media.example:443?transport=tcp",
  "username": "krot",
  "credential": "СЛОЖНЫЙ_СЕКРЕТ",
  "sni": "vk.com",
  "dns": "1.1.1.1",
  "split": ["*"],
  "mtu": 1200
}
`;

const EX_CSQTT = `# csqtt.env.example — переменные клиента csqtt (транспорт MQTT-TLS 8883)
# Скопируйте в .env рядом с бинарником csqtt:  cp csqtt.env.example .env
# Свой экземпляр:  KROT_ROLE=exit  на машине со свободным интернетом.

KROT_BROKER=mqtts://broker.example.com:8883

# пара топиков на сессию; <id> — уникальная строка ≥ 12 символов
KROT_TOPIC_IN=krot/<id>/in
KROT_TOPIC_OUT=krot/<id>/out

# 64 hex-символа (32 байта), одинаковый у client и exit
# сгенерировать:  openssl rand -hex 32
KROT_AES_KEY=0000000000000000000000000000000000000000000000000000000000000000

# client — закрытая сторона, exit — свободная сторона
KROT_ROLE=client
`;

const EX_MOSQ = `# /etc/mosquitto/conf.d/krot.conf
# Брокер для транспорта csqtt: TLS 8883, без анонимного доступа.
# Пользователи:  mosquitto_passwd -c /etc/mosquitto/passwd krot

listener 8883
certfile /etc/mosquitto/certs/server.crt
keyfile  /etc/mosquitto/certs/server.key
cafile   /etc/mosquitto/certs/ca.crt

allow_anonymous false
password_file /etc/mosquitto/passwd

max_queued_messages 1000
max_inflight_messages 100
message_size_limit 262144

per_listener_settings false
`;

const EX_OLCRTC = `# olcrtc.env.example — переменные самоподнятого сигналинга olcrtc
# docker run --env-file olcrtc.env -p 8443:8443 ghcr.io/openlibrecommunity/olcrtc

# адрес сигналинга; домен должен быть в белом списке целевой сети
SIGNALING_URL=wss://rtc.example.com/signaling

# SNI-маскировка под разрешённый медиа-домен
SNI=media.example-cdn.com

# room = приватный канал пары (≥ 12 символов)
ROOM=krot-nora-42

# client | exit
ROLE=client
`;

const SCRIPT_SETUP = `#!/usr/bin/env bash
# setup.sh — разворачивает krot-relay как systemd-сервис (Debian/Ubuntu)
# Запуск: sudo bash scripts/setup.sh
set -euo pipefail

APP_DIR="/opt/krot"
SERVICE="krot-relay"
REPO_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")/.." && pwd)"

[[ $EUID -eq 0 ]] || { echo "нужен root: sudo bash scripts/setup.sh"; exit 1; }
command -v node >/dev/null || { echo "node не найден (нужен >= 18): apt install nodejs npm"; exit 1; }

echo "==> копируем код в \${APP_DIR}"
mkdir -p "\${APP_DIR}"
cp -r "\${REPO_DIR}/relay/." "\${APP_DIR}/relay/"

echo "==> ставим зависимости"
(cd "\${APP_DIR}/relay" && npm install --omit=dev)

if ! id krot >/dev/null 2>&1; then
  echo "==> создаём пользователя krot"
  useradd --system --no-create-home --shell /usr/sbin/nologin krot
fi
chown -R krot:krot "\${APP_DIR}"

echo "==> ставим systemd-юнит"
cp "\${APP_DIR}/relay/krot-relay.service" /etc/systemd/system/\${SERVICE}.service
systemctl daemon-reload
systemctl enable --now \${SERVICE}

sleep 1
systemctl is-active \${SERVICE} >/dev/null && echo "==> OK: \${SERVICE} запущен (порт 8787)" \\
  || { echo "==> ОШИБКА: сервис не поднялся, смотрите: journalctl -u \${SERVICE} -n 30"; exit 1; }

cat <<'EOF'

Дальше:
  1. TLS: скопируйте relay/nginx.conf.example в /etc/nginx/conf.d/,
     подставьте домен и сертификаты, nginx -t && systemctl reload nginx
  2. Надзор: (crontab -e)  */1 * * * *  /opt/krot/scripts/watchdog.sh
  3. Клиент: wss://ваш-домен/tunnel?room=уникальное-имя
EOF
`;

const SCRIPT_WATCHDOG = `#!/usr/bin/env bash
# watchdog.sh — перезапускает krot-relay, если порт молчит.
# cron:  */1 * * * *  /opt/krot/scripts/watchdog.sh 8787
PORT="\${1:-8787}"

if ! (exec 3<>"/dev/tcp/127.0.0.1/\${PORT}") 2>/dev/null; then
  systemctl restart krot-relay
  logger -t krot "watchdog: порт \${PORT} молчал — krot-relay перезапущен"
  echo "$(date -Iseconds) restart: порт \${PORT} молчал" >&2
else
  exec 3>&- 3<&-
fi
`;

export const LICENSE_TEXT = `MIT License

Copyright (c) 2026 istie22

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;

export const REPO_TREE: RepoGroup[] = [
  {
    dir: ".",
    files: [
      { name: "README.md", lang: "md", note: "витрина репозитория", content: README },
      { name: "LICENSE", lang: "txt", note: "MIT", content: LICENSE_TEXT },
      { name: ".gitignore", lang: "cfg", note: "node_modules, dist, секреты", content: GITIGNORE },
      { name: "CHANGELOG.md", lang: "md", note: "история версий", content: CHANGELOG },
      { name: "SECURITY.md", lang: "md", note: "модель угроз", content: SECURITY },
    ],
  },
  {
    dir: "relay/",
    files: [
      { name: "server.js", lang: "js", note: "сервер реле, ~100 строк", content: RELAY_SERVER },
      { name: "package.json", lang: "json", note: "единственная зависимость: ws", content: RELAY_PKG },
      { name: "README.md", lang: "md", note: "развёртывание реле", content: RELAY_README },
      { name: "krot-relay.service", lang: "ini", note: "systemd-юнит", content: RELAY_SERVICE },
      { name: "nginx.conf.example", lang: "nginx", note: "TLS-терминация", content: RELAY_NGINX },
    ],
  },
  {
    dir: "docs/",
    files: [
      { name: "user-guide.md", lang: "md", note: "руководство пользователя", content: DOCS_USER },
      { name: "admin-guide.md", lang: "md", note: "руководство администратора", content: DOCS_ADMIN },
    ],
  },
  {
    dir: "examples/",
    files: [
      { name: "krot-vk-turn.conf", lang: "json", note: "proxy-turn-vk-android", content: EX_VKTURN },
      { name: "csqtt.env.example", lang: "env", note: "клиент csqtt", content: EX_CSQTT },
      { name: "mosquitto-krot.conf", lang: "ini", note: "брокер MQTT", content: EX_MOSQ },
      { name: "olcrtc.env.example", lang: "env", note: "сигналинг olcrtc", content: EX_OLCRTC },
    ],
  },
  {
    dir: "scripts/",
    files: [
      { name: "setup.sh", lang: "sh", note: "развёртывание одним запуском", content: SCRIPT_SETUP },
      { name: "watchdog.sh", lang: "sh", note: "cron-надзор за реле", content: SCRIPT_WATCHDOG },
    ],
  },
];
