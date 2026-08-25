import { useEffect, useState } from "react";
import { CopyBtn, Icon, I } from "./ui";

/* ════════════════════════ блоки документации ═══════════════════════ */

function Sec({ id, kicker, title, children }: { id: string; kicker: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-[84px] panel p-4 sm:p-5 reveal">
      <p className="font-mono text-[10px] tracking-[0.24em] text-amber uppercase">{kicker}</p>
      <h2 className="font-display text-[15.5px] font-bold mt-1.5 mb-3.5">{title}</h2>
      <div className="text-[13px] text-ink2 leading-[1.75] flex flex-col gap-3.5">{children}</div>
    </section>
  );
}

function Code({ title, code }: { title: string; code: string }) {
  return (
    <div className="relative border border-line bg-[#0a0f0d]">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-line bg-[#0e1512]">
        <span className="font-mono text-[10px] tracking-[0.14em] text-ink3 uppercase">{title}</span>
        <CopyBtn text={code} small label="копировать" />
      </div>
      <pre className="p-3.5 text-[11px] leading-[1.65] font-mono text-ink2 overflow-x-auto whitespace-pre">{code}</pre>
    </div>
  );
}

function Callout({ tone, title, children }: { tone: "warn" | "tip" | "info"; title: string; children: React.ReactNode }) {
  const map = {
    warn: { c: "#ff6b5e", bg: "rgba(255,107,94,0.06)", b: "rgba(255,107,94,0.35)" },
    tip: { c: "#4ee6a0", bg: "rgba(78,230,160,0.05)", b: "rgba(78,230,160,0.3)" },
    info: { c: "#ffb224", bg: "rgba(255,178,36,0.05)", b: "rgba(255,178,36,0.3)" },
  }[tone];
  return (
    <div className="px-3.5 py-3" style={{ background: map.bg, border: `1px solid ${map.b}`, borderLeft: `3px solid ${map.c}` }}>
      <p className="font-mono text-[10px] tracking-[0.18em] uppercase font-bold" style={{ color: map.c }}>{title}</p>
      <div className="text-[12px] text-ink2 leading-relaxed mt-1">{children}</div>
    </div>
  );
}

function Tbl({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="overflow-x-auto border border-line">
      <table className="w-full text-[12px] font-mono">
        <thead>
          <tr className="bg-[#0e1512] text-ink3 text-[10px] tracking-[0.14em] uppercase">
            {head.map((h) => <th key={h} className="text-left px-3 py-2 font-semibold whitespace-nowrap">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={`border-t border-line ${i % 2 ? "bg-[#0e1512]/50" : ""}`}>
              {r.map((c, j) => <td key={j} className="px-3 py-2 align-top text-ink2">{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Steps({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <ol className="flex flex-col gap-0">
      {items.map(([t, d], i) => (
        <li key={i} className="flex gap-3.5 relative pb-4 last:pb-0">
          {i < items.length - 1 && <span className="absolute left-[13px] top-8 bottom-0 w-px bg-line" />}
          <span className="grid place-items-center w-[27px] h-[27px] flex-none border border-amber/50 bg-[#171204] font-display text-[11px] font-bold text-amber">{i + 1}</span>
          <div className="pt-0.5">
            <p className="text-[13px] font-semibold text-ink">{t}</p>
            <div className="text-[12.5px] text-ink2 leading-relaxed mt-0.5">{d}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}

function Check({ items }: { items: string[] }) {
  return (
    <ul className="grid sm:grid-cols-2 gap-x-5 gap-y-2">
      {items.map((c) => (
        <li key={c} className="flex items-start gap-2.5 text-[12.5px] text-ink2 leading-snug">
          <span className="text-mint mt-[2px] flex-none"><Icon d={I.check} size={13} sw={2.4} /></span>{c}
        </li>
      ))}
    </ul>
  );
}

/* ════════════════════════ оглавление ═══════════════════════ */

const TOC: { group: string; tone: "mint" | "amber"; items: { id: string; t: string }[] }[] = [
  {
    group: "Руководство пользователя", tone: "mint",
    items: [
      { id: "u-quick", t: "Быстрый старт" },
      { id: "u-transport", t: "Транспорты и сигналинг" },
      { id: "u-console", t: "Консоль запросов" },
      { id: "u-phone", t: "Выход со смартфона" },
      { id: "u-how", t: "Как устроен обход" },
      { id: "u-faq", t: "Вопросы и ответы" },
      { id: "u-trouble", t: "Устранение сбоев" },
    ],
  },
  {
    group: "Руководство администратора", tone: "amber",
    items: [
      { id: "a-arch", t: "Архитектура и протокол" },
      { id: "a-relay", t: "Развёртывание WS-реле" },
      { id: "a-turn", t: "Свой TURN (coturn)" },
      { id: "a-native", t: "Нативные транспорты" },
      { id: "a-monitor", t: "Мониторинг и нормы" },
      { id: "a-security", t: "Чек-лист безопасности" },
      { id: "a-runbook", t: "Ранбук инцидентов" },
    ],
  },
];

const RELAY_CODE = `// node krot-relay.js — минимальное реле протокола КРОТа (node ≥ 18, единственная зависимость: npm i ws)
import { WebSocketServer } from "ws";
const wss = new WebSocketServer({ port: 8787, path: "/tunnel" });
const rooms = new Map(); // имя комнаты -> [client, exit]

wss.on("connection", (ws, req) => {
  const room = new URL(req.url, "http://x").searchParams.get("room") ?? "default";
  const pair = rooms.get(room) ?? [];
  pair.push(ws); rooms.set(room, pair);
  ws.on("message", (raw) => {
    const msg = JSON.parse(raw);
    const other = pair.find((s) => s !== ws && s.readyState === 1);
    // hello/welcome — внутри пары, req/res/ping/pong — пересылаются напарнику
    if (other && msg.t !== "hello" && msg.t !== "welcome") other.send(raw);
    if (msg.t === "hello" && other?.readyState === 1)
      ws.send(JSON.stringify({ t: "welcome", role: msg.role === "client" ? "exit" : "client" }));
  });
  ws.on("close", () => {
    rooms.set(room, pair.filter((s) => s !== ws));
    pair.filter((s) => s !== ws).forEach((s) => s.send(JSON.stringify({ t: "bye", reason: "напарник ушёл" })));
  });
});
console.log("krot-relay: ws://0.0.0.0:8787/tunnel?room=…");`;

const SYSTEMD_CODE = `# /etc/systemd/system/krot-relay.service
[Unit]
Description=KROT WS relay
After=network.target

[Service]
ExecStart=/usr/bin/node /opt/krot/relay/server.js
Restart=always
RestartSec=3
User=krot
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target

# sudo systemctl daemon-reload && sudo systemctl enable --now krot-relay`;

const NGINX_CODE = `# /etc/nginx/conf.d/krot-relay.conf — TLS-терминация поверх реле
server {
  listen 443 ssl;
  server_name relay.example.com;          # домен из белого списка

  ssl_certificate     /etc/ssl/relay.crt;
  ssl_certificate_key /etc/ssl/relay.key;
  ssl_protocols       TLSv1.2 TLSv1.3;

  location /tunnel {
    proxy_pass http://127.0.0.1:8787;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 3600s;             # держим длинные WS-сессии
  }
}`;

const COTURN_CODE = `# /etc/turnserver.conf
listening-port=3478
tls-listening-port=5349
realm=krot.example.com
server-name=krot.example.com
lt-cred-mech
user=krot:СЛОЖНЫЙ_СЕКРЕТ
cert=/etc/ssl/relay.crt
pkey=/etc/ssl/relay.key
no-multicast-peers
min-port=49152
max-port=65535

# sudo systemctl enable --now coturn`;

const TURN_JS_CODE = `// src/lib/webrtc.ts — добавить свой TURN в STUN_CONF
const STUN_CONF: RTCConfiguration = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    {
      urls: "turns:krot.example.com:5349?transport=tcp",
      username: "krot",
      credential: "СЛОЖНЫЙ_СЕКРЕТ",
    },
  ],
  iceTransportPolicy: "all",
};`;

const VKTURN_CODE = `# krot-vk-turn.conf — импорт в proxy-turn-vk-android (Settings → Import)
{
  "transport": "vk-turn",
  "turn": "turns:turn.vk-media.example:443?transport=tcp",
  "username": "krot",
  "credential": "СЛОЖНЫЙ_СЕКРЕТ",
  "sni": "vk.com",
  "dns": "1.1.1.1",
  "split": ["*"],
  "mtu": 1200
}`;

const CSQTT_CODE = `# /etc/mosquitto/conf.d/krot.conf — брокер для csqtt
listener 8883
certfile /etc/mosquitto/certs/server.crt
keyfile  /etc/mosquitto/certs/server.key
allow_anonymous false
password_file /etc/mosquitto/passwd
max_queued_messages 1000

# ── переменные клиента csqtt (.env) ──
KROT_BROKER=mqtts://broker.example.com:8883
KROT_TOPIC_IN=krot/7f3a91/in
KROT_TOPIC_OUT=krot/7f3a91/out
KROT_AES_KEY=<64 hex-символа, 32 байта>
KROT_ROLE=client        # или exit на второй машине`;

/* ════════════════════════ сама панель ═══════════════════════ */

export default function ManualPanel() {
  const [active, setActive] = useState("u-quick");

  useEffect(() => {
    const obs = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); }),
      { rootMargin: "-90px 0px -62% 0px", threshold: 0 },
    );
    TOC.flatMap((g) => g.items).forEach((i) => {
      const el = document.getElementById(i.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="flex flex-col gap-4">
      <div className="panel p-4 flex flex-wrap items-center gap-3 print-hidden">
        <div className="mr-auto">
          <p className="font-mono text-[10px] tracking-[0.24em] text-amber uppercase">КРОТ · документация v0.9</p>
          <h1 className="font-display text-[17px] font-bold mt-1">Руководство пользователя и администратора</h1>
        </div>
        <button className="btn btn-mint px-3.5 py-2 text-[12px] inline-flex items-center gap-2" onClick={() => window.print()}>
          <Icon d={I.doc} size={13} /> Печать / PDF
        </button>
      </div>

      <div className="grid lg:grid-cols-[236px_minmax(0,1fr)] gap-4 items-start">
        {/* ── оглавление ── */}
        <nav className="panel-flat p-3 lg:sticky lg:top-[74px] print-hidden">
          <div className="hidden lg:flex flex-col gap-4">
            {TOC.map((g) => (
              <div key={g.group}>
                <p className={`label mb-2 ${g.tone === "mint" ? "text-mint-dim" : "text-amber-dim"}`}>{g.group}</p>
                <ul className="flex flex-col gap-0.5">
                  {g.items.map((i) => (
                    <li key={i.id}>
                      <button onClick={() => jump(i.id)}
                        className={`w-full text-left px-2.5 py-1.5 text-[12px] border-l-2 transition-colors cursor-pointer ${active === i.id ? "border-mint text-mint bg-[#13201a]" : "border-line text-ink2 hover:text-ink hover:border-line2"}`}>
                        {i.t}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="lg:hidden flex gap-1.5 overflow-x-auto pb-1">
            {TOC.flatMap((g) => g.items).map((i) => (
              <button key={i.id} onClick={() => jump(i.id)}
                className={`btn px-2.5 py-1.5 text-[11px] flex-none ${active === i.id ? "border-mint-dim text-mint" : ""}`}>
                {i.t}
              </button>
            ))}
          </div>
        </nav>

        {/* ── содержимое ── */}
        <div className="flex flex-col gap-4 min-w-0">

          {/* ═══════════ ПОЛЬЗОВАТЕЛЬ ═══════════ */}

          <Sec id="u-quick" kicker="пользователю · 01" title="Быстрый старт — туннель за 30 секунд">
            <p>Вам нужно <b className="text-ink">два устройства</b>: клиент (откуда нужен доступ, может быть в закрытой сети) и выход
              (любая машина со свободным интернетом — домашний ПК, VPS, второй телефон). Строка сигналинга передаётся
              между ними любым удобным каналом: мессенджер, QR, AirDrop.</p>
            <Steps items={[
              ["Создайте вызов на клиенте", <>Вкладка <b className="text-ink">Туннель</b> → транспорт «P2P WebRTC» → кнопка <b className="text-mint">«Создать вызов»</b>. Появится строка CALL (~1–2 КБ) и QR-код.</>],
              ["Передайте строку на выход", <>Кнопки <b className="text-ink">Копировать</b>, <b className="text-ink">QR</b> (сфотографировать камерой) или <b className="text-ink">Ссылка</b> — вся информация зашита в URL вида <span className="font-mono text-[11.5px] text-amber">#s=…&as=exit</span>, на выходе откроется нужная вкладка сама.</>],
              ["Примите вызов на выходе", <>Вкладка <b className="text-ink">Мост</b> → вставьте строку → <b className="text-mint">«Принять выход»</b>. Появится строка ANSWER.</>],
              ["Верните ANSWER клиенту", <>На клиенте вставьте ANSWER → <b className="text-mint">«Принять ответ»</b>. Через 2–10 секунд (сборка ICE) статус сменится на <b className="text-mint">В ЭФИРЕ</b>.</>],
              ["Пользуйтесь", <>Консоль запросов внизу активна: любой URL уйдёт через выходной узел. Телеметрия справа показывает задержку, трафик и счётчик запросов.</>],
            ]} />
            <Callout tone="tip" title="Совет">
              Если выход — ваш смартфон, проще всего открыть на нём <b>Ссылку</b> из шага 2: вкладка «Мост» откроется сама,
              останется нажать «Принять выход», а ANSWER скопировать одной кнопкой.
            </Callout>
          </Sec>

          <Sec id="u-transport" kicker="пользователю · 02" title="Транспорты и способы передачи сигналинга">
            <Tbl head={["транспорт", "когда выбирать", "шифрование", "ограничения"]} rows={[
              [<b className="text-mint">P2P WebRTC</b>, "оба устройства в интернете; NAT не глухой", "DTLS-SRTP, сквозное", "симметричный NAT без TURN не проходится"],
              [<b className="text-mint">Ссылка #s=…</b>, "удобная передача на смартфон / другу", "то же P2P", "длинный URL — лучше QR"],
              [<b className="text-amber">WS-реле</b>, "жёсткий NAT, корпоративный файрвол", "TLS до реле (wss); см. предупреждение", "нужен свой или доверенный relay"],
            ]} />
            <p><b className="text-ink">P2P WebRTC.</b> Устройства соединяются напрямую: клиент шлёт offer, выход отвечает answer,
              дальше данные идут DataChannel-ом (поверх UDP, обычно порт 443 через STUN-обнаружение). Ключи DTLS не покидают
              браузеры — промежуточные узлы видят только шифротекст.</p>
            <p><b className="text-ink">Ссылка.</b> Кнопка «Ссылка» упаковывает CALL в URL текущего приложения. На выходе ссылка
              открывает вкладку «Мост» с уже подставленной строкой; кнопка «Ответ-ссылка» делает обратное для ANSWER.</p>
            <p><b className="text-ink">WS-реле.</b> Вставьте адрес вида <span className="font-mono text-[11.5px] text-amber">wss://relay.example.com/tunnel?room=нора-42</span> и
              нажмите «Поднять по реле». Имя комнаты — ваш приватный канал: используйте уникальные имена. Развёртывание реле — в
              разделе <button className="text-mint underline decoration-dotted cursor-pointer" onClick={() => jump("a-relay")}>«Развёртывание WS-реле»</button>.</p>
            <Callout tone="warn" title="Внимание про реле">
              Реле пересылает JSON открыто внутри TLS-сессии: оператор реле видит адреса запросов (но не ключи шифрования).
              Поэтому — только wss, только доверенный relay, только уникальные комнаты. Для параноидального режима используйте P2P.
            </Callout>
          </Sec>

          <Sec id="u-console" kicker="пользователю · 03" title="Консоль запросов">
            <p>Мини-браузер, который ходит в интернет <b className="text-ink">через туннель</b>: запрос уходит выходному узлу, тот выполняет его
              со своей стороны и возвращает статус, заголовки и тело.</p>
            <Tbl head={["элемент", "назначение"]} rows={[
              ["метод + URL", "GET / POST / HEAD; схема https:// подставляется сама, Enter — отправить"],
              ["быстрые цели", "httpbin.org/ip — проверить IP выхода; api.github.com — живой тест JSON"],
              ["статус", "зелёный 2xx; opq — opaque: хост доступен, но сайт закрыл чтение CORS (норма для браузера)"],
              ["тело / заголовки", "ответ обрезается на 1.2 МБ; вкладки переключают представление"],
              ["журнал", "последние 12 запросов, хранятся локально, клик — открыть ответ заново"],
            ]} />
            <Callout tone="info" title="Почему opaque">
              Выходной узел в браузере связан CORS-политикой сайтов: если сайт не разрешает кросс-доменное чтение, тело ответа
              недоступно. Факт доступности хоста при этом доказан. Полноценный сокет-доступ без CORS дают нативные клиенты —
              раздел <button className="text-amber underline decoration-dotted cursor-pointer" onClick={() => jump("a-native")}>«Нативные транспорты»</button>.
            </Callout>
          </Sec>

          <Sec id="u-phone" kicker="пользователю · 04" title="Выходной узел со смартфона">
            <Steps items={[
              ["Откройте ссылку вызова", "Chrome на Android или Safari на iOS; вкладка «Мост» подставится автоматически."],
              ["Запретите усыпление", "Android: Настройки → Батарея → без ограничений для браузера. iOS: не переключайтесь из Safari — фоновый WebRTC закрывается системой."],
              ["Держите экран включённым", "На время сессии поставьте «не гасить экран» — иначе ОС прибьёт соединение через 1–3 минуты."],
              ["Примите вызов и верните ANSWER", "Кнопка «Ответ-ссылка» отдаёт ANSWER ссылкой — клиенту достаточно её открыть."],
            ]} />
            <p>Смартфон-выход удобен для мобильного интернета (LTE часто лояльнее к WebRTC, чем корпоративный Wi-Fi).
              При обрыве клиент запишет «напарник ушёл» в журнал — просто повторите шаги 3–4, строка вызова на клиенте остаётся прежней,
              пока вы не нажали «Разорвать».</p>
          </Sec>

          <Sec id="u-how" kicker="пользователю · 05" title="Как устроен обход белого списка">
            <Tbl head={["слой", "что видит DPI", "что внутри на самом деле"]} rows={[
              ["1 · маска", "TLS к разрешённому сервису: белый SNI, порт 443, поведение штатного приложения", "легитимный handshake, поток пропускается фильтром"],
              ["2 · нора", "медиа-поток TURN / MQTT-телеметрия / WebRTC-звонок", "зашифрованный канал КРОТа: DataChannel (DTLS) или AES поверх топиков"],
              ["3 · выход", "обычный трафик выходного узла", "ваши запросы к мировому интернету с «чистой» стороны"],
            ]} />
            <p>Принцип один: не пробивать фильтр, а <b className="text-ink">проехать в разрешённом транспорте</b>. Поэтому пресеты на вкладке
              «Пресеты» используют VK TURN, MQTT и WebRTC-сигналинг — протоколы, которые белые списки обязаны пропускать,
              чтобы не ломать собственные сервисы.</p>
          </Sec>

          <Sec id="u-faq" kicker="пользователю · 06" title="Вопросы и ответы">
            <div className="flex flex-col gap-2">
              {[
                ["Это безопасно?", "DataChannel защищён DTLS-SRTP: сквозное шифрование, ключи не покидают устройства. Главное правило — доверяйте своему выходному узлу: он видит, какие адреса вы запрашиваете. Не принимайте offer-ссылки от незнакомцев."],
                ["Что передаётся через строки CALL/ANSWER?", "Только SDP-описание сессии и ICE-кандидаты (адреса для соединения). Трафика и ключей там нет; строки одноразовые и самодостаточные."],
                ["Работает ли без интернета вообще?", "Да, в пределах одной сети: WebRTC поднимется по локальным ICE-кандидатам (общий Wi-Fi) — удобно как резервный канал между своими устройствами."],
                ["Сколько это живёт?", "Пока открыты обе вкладки. Пинг каждые 2.5 с держит канал; при засыпании вкладки соединение может закрыться — повторное принятие ANSWER занимает 10 секунд."],
                ["Какой лимит трафика?", "Технически — ширина канала выхода. Тело ответа обрезается на 1.2 МБ за запрос; для файлов используйте нативные клиенты."],
              ].map(([q, a]) => (
                <details key={q} className="faq border border-line bg-[#0e1512]">
                  <summary className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-panel2 transition-colors">
                    <span className="text-[13px] font-semibold">{q}</span>
                    <span className="faq-x text-amber font-mono text-[15px] flex-none">+</span>
                  </summary>
                  <p className="px-3.5 pb-3.5 text-[12.5px] text-ink2 leading-relaxed">{a}</p>
                </details>
              ))}
            </div>
          </Sec>

          <Sec id="u-trouble" kicker="пользователю · 07" title="Устранение сбоев">
            <Tbl head={["симптом", "вероятная причина", "действие"]} rows={[
              ["вызов создан, но «В ЭФИРЕ» не наступает", "глухой NAT, UDP закрыт, нет TURN", "перейти на WS-реле; админ — поднять coturn (раздел a-turn)"],
              ["«ответ не принят» / «битый offer»", "строка повреждена при копировании", "создать вызов заново и передать строку целиком (лучше QR или ссылкой)"],
              ["статус В ЭФИРЕ, но в консоли opq", "сайт закрыт CORS", "это норма: хост доступен; для тела ответа — нативный клиент"],
              ["канал рвётся через 1–3 минуты", "ОС усыпила вкладку/экран", "запретить оптимизацию батареи, не гасить экран, держать вкладку активной"],
              ["задержка > 300 мс", "далёкий выход или перегруженное реле", "сменить выходной узел на ближний регион; проверить нагрузку relay"],
              ["ошибка ws: 1006", "реле недоступно или нет wss", "проверить адрес, наличие ?room=, сертификат TLS на реле"],
            ]} />
          </Sec>

          {/* ═══════════ АДМИНИСТРАТОР ═══════════ */}

          <Sec id="a-arch" kicker="администратору · 01" title="Архитектура и протокол">
            <p>Роли: <b className="text-mint">client</b> (инициирует запросы), <b className="text-mint">exit</b> (исполняет их со свободной стороны),
              <b className="text-amber"> relay</b> (опциональный транзит, содержимое не интерпретирует). Фрейминг: один JSON-объект =
              одно сообщение DataChannel / WS. Тело ответа обрезается на 1.2 МБ, таймаут запроса 20 с.</p>
            <Tbl head={["t", "направление", "payload", "назначение"]} rows={[
              ["hello", "C→E", "role", "рукопожатие, объявление роли"],
              ["welcome", "E→C", "role", "подтверждение пары"],
              ["req", "C→E", "id, method, url", "запрос на исполнение"],
              ["res", "E→C", "id, ok, status, headers, body, bytes, ms, note, truncated", "ответ; status 0 = opaque (CORS)"],
              ["ping / pong", "C⇄E", "id", "замер RTT, каждые 2.5 с в состоянии online"],
              ["bye", "обе", "reason", "корректный разрыв; причина попадает в журнал напарника"],
            ]} />
            <Tbl head={["транспорт", "шифрование", "что видно посреднику"]} rows={[
              ["DataChannel (P2P)", "DTLS-SRTP, ключи на устройствах", "только шифротекст и метаданные ICE"],
              ["WS-реле", "TLS до реле", "JSON целиком — поэтому только доверенный relay"],
            ]} />
          </Sec>

          <Sec id="a-relay" kicker="администратору · 02" title="Развёртывание WS-реле">
            <p>Реле — 40 строк Node.js без состояния: держит пары <span className="font-mono text-[11.5px]">room → [client, exit]</span> и пересылает
              сообщения. Установка: <span className="font-mono text-[11.5px] text-amber">npm i ws</span>, запуск <span className="font-mono text-[11.5px] text-amber">node relay.js</span>.
              Продакшен-версия с лимитами и уборкой простаивающих комнат лежит в репозитории: <span className="font-mono text-[11.5px]">relay/server.js</span> (вкладка «Файлы»).</p>
            <Code title="relay.js · минимальная версия" code={RELAY_CODE} />
            <div className="grid md:grid-cols-2 gap-3">
              <Code title="systemd" code={SYSTEMD_CODE} />
              <Code title="nginx + TLS" code={NGINX_CODE} />
            </div>
            <Tbl head={["параметр", "норма", "комментарий"]} rows={[
              ["потребление", "~15 МБ RAM на 100 пар", "бутылочное горлышко — сеть, не CPU"],
              ["трафик пары", "1 КБ/с простой · до ~1 МБ/с под нагрузкой", "пинги + JSON-фрейминг"],
              ["read_timeout", "≥ 3600 с", "иначе nginx рвёт длинные WS-сессии"],
              ["комнаты", "одна на сессию, имена ≥ 12 символов", "имя = пароль канала"],
            ]} />
            <Callout tone="warn" title="Логи реле">
              Если включаете журнал подключений — логируйте только IP, комнату и время. Тела req/res не пишите ни при каких
              обстоятельствах: это чужой трафик.
            </Callout>
          </Sec>

          <Sec id="a-turn" kicker="администратору · 03" title="Свой TURN-сервер (coturn)">
            <p>Если у клиентов глухой NAT, P2P без TURN не соберётся. Поднимите coturn на домене из белого списка
              (обычно фронт разрешённого CDN) и добавьте его в конфиг WebRTC клиента:</p>
            <div className="grid md:grid-cols-2 gap-3">
              <Code title="turnserver.conf" code={COTURN_CODE} />
              <Code title="правка в src/lib/webrtc.ts" code={TURN_JS_CODE} />
            </div>
            <p>Рекомендации: только TURNS (5349, TCP) — 443-й UDP часто режут; cred-mech lt с короткоживущими паролями
              (ttl 10 минут, генерация на стороне реле); мин-порт/макс-порт ограничить и открыть в файрволе.</p>
          </Sec>

          <Sec id="a-native" kicker="администратору · 04" title="Нативные транспорты для продакшена">
            <p>Браузерный мост — для быстрых сессий. Постоянный трафик ведите нативными клиентами (вкладка «Пресеты» собирает
              конфиги автоматически):</p>
            <p><b className="text-ink">proxy-turn-vk-android</b> — Android-клиент, маскирующий трафик под TURN-медиа VK.
              Собрать APK из релизов репозитория, импортировать конфиг, включить тумблер:</p>
            <Code title="krot-vk-turn.conf" code={VKTURN_CODE} />
            <p><b className="text-ink">csqtt</b> — туннель поверх MQTT-TLS (порт 8883, выглядит как телеметрия IoT — почти всюду в белых
              списках). Поднимите Mosquitto и раздайте клиентам переменные:</p>
            <Code title="mosquitto + .env" code={CSQTT_CODE} />
            <p><b className="text-ink">olcrtc</b> — самоподнятый сигналинг WebRTC (docker-образ из репозитория openlibrecommunity);
              клиенты соединяются через wss://ваш-домен/signaling, SNI маскируется под разрешённый медиа-домен.</p>
            <Tbl head={["клиент", "транспорт", "сильная сторона", "проверка"]} rows={[
              ["proxy-turn-vk-android", "TURN/TLS 443, SNI vk", "маскировка под медиа-трафик VK", "2ip.ru → IP выхода"],
              ["csqtt", "MQTT-TLS 8883", "проходит IoT-белые списки", "mosquitto_sub на топике out"],
              ["olcrtc", "WebRTC / свой сигналинг", "полный контроль инфраструктуры", "journalctl -u olcrtc"],
            ]} />
          </Sec>

          <Sec id="a-monitor" kicker="администратору · 05" title="Мониторинг и нормы">
            <p>На клиенте метрики уже живут в панели телеметрии (спарклайн задержки, счётчики, журнал). Для инфраструктуры
              отслеживайте:</p>
            <Tbl head={["метрика", "источник", "норма", "тревога"]} rows={[
              ["RTT пинга p50", "sparkline клиента / res.ms", "< 150 мс", "> 400 мс 5 мин"],
              ["доля ошибок req", "res.ok=false / reqs", "< 2 %", "> 10 % — проверить выход"],
              ["потери пингов", "журнал «пинг не вернулся»", "< 1 %", "> 5 % за 3 мин"],
              ["uptime реле", "systemd + nginx stub_status", "> 99.5 %", "рестарт > 1/час"],
              ["RAM exit-узла", "браузер/htop", "< 400 МБ", "рост без нагрузки — утечка"],
            ]} />
            <Callout tone="tip" title="Алертинг">
              Простейший watchdog: cron-скрипт шлёт GET через туннель раз в минуту (клиентский API консоли или curl через
              нативный клиент); три ошибки подряд — уведомление в ваш мессенджер. Готовый вариант — scripts/watchdog.sh в репозитории.
            </Callout>
          </Sec>

          <Sec id="a-security" kicker="администратору · 06" title="Чек-лист безопасности">
            <Check items={[
              "только wss / TLS 1.2+ на реле и TURN",
              "уникальные имена комнат и AES-ключи на каждую сессию",
              "выходной узел — только доверенное устройство",
              "тела и заголовки req/res не логируются нигде",
              "rate-limit на клиенте (~10 req/с) против злоупотреблений",
              "TURN-пароли с ttl, ротация раз в месяц",
              "SNI-домены маскировки — реально белые в целевой сети",
              "exit не слушает 0.0.0.0 без необходимости",
              "обновления клиентов и аудит зависимостей (npm audit)",
              "резервный транспорт развёрнут до того, как понадобится",
            ]} />
          </Sec>

          <Sec id="a-runbook" kicker="администратору · 07" title="Ранбук инцидентов">
            <Tbl head={["инцидент", "диагностика", "действия (цель — 5 минут)"]} rows={[
              ["выход отвалился", "журнал клиента: «напарник ушёл»", "1) перезапустить вкладку выхода 2) клиент принимает ANSWER заново — CALL жив, пока не нажат «Разорвать»"],
              ["реле лежит", "nginx 502 / ws 1006 у всех пар", "systemctl restart krot-relay; проверить порт 8787 и лимиты conntrack; пары переподключатся сами при новом hello"],
              ["выросла задержка", "sparkline > 300 мс", "сменить регион relay/exit; проверить загрузку coturn (turnadmin -s); откатить недавние правки nginx"],
              ["SNI-домен исключили из белого", "массовые обрывы у всех клиентов", "поднять зеркало на запасном домене; обновить sni в конфигах пресетов; разослать клиентам новые конфиги"],
              ["подозрение на компрометацию комнаты", "неизвестные пары в логах реле", "убить комнату (рестарт реле), сменить имена/ключи, проверить журнал запросов выхода"],
            ]} />
            <p className="font-mono text-[11px] text-ink3">
              // правило двух каналов: у каждого клиента всегда настроен запасной транспорт (P2P ⇄ relay ⇄ csqtt),
              // переключение — одна строка конфига, а не аварийный проект.
            </p>
          </Sec>

          <div className="panel-flat p-4 flex items-start gap-3">
            <span className="text-amber mt-0.5 flex-none"><Icon d={I.book} size={16} /></span>
            <p className="text-[11.5px] text-ink3 leading-relaxed">
              Документация отпечатывается кнопкой «Печать / PDF» — оглавление и интерфейс скрываются, остаётся чистый текст.
              КРОТ предназначен для доступа к информации на собственных устройствах; ответственность за применение несёт оператор.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
