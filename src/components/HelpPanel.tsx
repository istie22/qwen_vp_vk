import { useEffect, useRef } from "react";
import { CopyBtn, Icon, I, SectionTitle } from "./ui";

const RELAY_CODE = `// node krot-relay.js — минимальное реле протокола КРОТа (node ≥ 18, без библиотек: npm i ws)
import { WebSocketServer } from "ws";
const wss = new WebSocketServer({ port: 8787, path: "/tunnel" });
const rooms = new Map(); // id комнаты -> [client, exit]

wss.on("connection", (ws, req) => {
  const room = new URL(req.url, "http://x").searchParams.get("room") ?? "default";
  const pair = rooms.get(room) ?? [];
  pair.push(ws); rooms.set(room, pair);
  ws.on("message", (raw) => {
    const msg = JSON.parse(raw);
    // hello/welcome остаются внутри пары, req/res/ping/pong — пересылаются
    const other = pair.find((s) => s !== ws && s.readyState === 1);
    if (other && msg.t !== "hello" && msg.t !== "welcome") other.send(raw);
    if (msg.t === "hello" && other?.readyState === 1) {
      ws.send(JSON.stringify({ t: "welcome", role: msg.role === "client" ? "exit" : "client" }));
    }
  });
  ws.on("close", () => {
    rooms.set(room, pair.filter((s) => s !== ws));
    pair.filter((s) => s !== ws).forEach((s) => s.send(JSON.stringify({ t: "bye", reason: "напарник ушёл" })));
  });
});
console.log("krot-relay слушает ws://0.0.0.0:8787/tunnel?room=…");`;

const FAQ = [
  {
    q: "Почему трафик VK / Max / Wildberries проходит?",
    a: "Фильтры белого списка разрешают соединения с доменами и портами крупных разрешённых сервисов, чтобы не ломать их работу. Туннель оборачивает ваши данные в поток, неотличимый от штатного трафика такого сервиса (TURN-медиа VK, MQTT-телеметрия, WebRTC-звонок), — для DPI это просто «разрешённое приложение общается со своим сервером».",
  },
  {
    q: "Что нужно для P2P-моста из браузера?",
    a: "Два браузера и один канал передачи короткой строки (мессенджер, QR, AirDrop). Никаких серверов: WebRTC соединяет устройства напрямую через STUN, а если NAT глухой — поможет свой TURN или режим WS-реле. Строка вызова — это и есть весь сигналинг, она самодостаточна.",
  },
  {
    q: "Это безопасно?",
    a: "DataChannel защищён DTLS-SRTP (сквозное шифрование, ключи не покидают устройства). Главное правило: доверяйте выходному узлу — он видит, какие адреса вы запрашиваете. Не поднимайте мост для незнакомцев и не запускайте чужие offer-ссылки из непроверенных источников.",
  },
  {
    q: "Почему некоторые ответы приходят «opaque»?",
    a: "Выходной узел в браузере ограничен CORS-политикой сайтов: если сайт не разрешает кросс-доменные запросы, прочитать тело нельзя (браузер отдаёт непрозрачный ответ). Факт доступности хоста при этом доказан. Нативные клиенты — proxy-turn-vk-android, csqtt — работают на уровне сокета и этого ограничения не имеют.",
  },
  {
    q: "Как связать два устройства в одной сети без интернета?",
    a: "WebRTC умеет ходить по локальным ICE-кандидатам: строка вызова содержит LAN-адреса, и при общем Wi-Fi соединение поднимется даже без внешнего интернета — удобно как резервный канал между своими устройствами.",
  },
];

function Step({ n, title, text }: { n: string; title: string; text: string }) {
  return (
    <div className="relative pl-12">
      <span className="absolute left-0 top-0 grid place-items-center w-8 h-8 border border-amber/50 bg-[#171204] font-display text-[12px] font-bold text-amber">{n}</span>
      <h3 className="font-display text-[12.5px] font-semibold tracking-wide uppercase">{title}</h3>
      <p className="text-[12px] text-ink2 leading-relaxed mt-1.5">{text}</p>
    </div>
  );
}

export default function HelpPanel() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const els = ref.current?.querySelectorAll("[data-rv]");
    if (!els) return;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) { (e.target as HTMLElement).classList.add("reveal"); io.unobserve(e.target); } }),
      { threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="flex flex-col gap-4">
      <div className="panel p-4" data-rv>
        <SectionTitle n="?">Как устроен обход</SectionTitle>
        <div className="grid sm:grid-cols-3 gap-5 mt-2">
          <Step n="1" title="Маска" text="Клиент открывает TLS-сессию к разрешённому сервису: SNI белый, порт 443, поведение как у штатного приложения. DPI пропускает поток по белому списку." />
          <Step n="2" title="Нора" text="Внутри белого потока — зашифрованный туннель КРОТа: WebRTC DataChannel (DTLS), MQTT-топики с AES или TURN-релей VK. Содержимое нечитаемо на всём пути." />
          <Step n="3" title="Выход" text="На свободном конце доверенный узел распаковывает запрос, сходит в мировой интернет и вернёт ответ обратно той же норой." />
        </div>
      </div>

      <div className="panel p-4" data-rv>
        <SectionTitle n="λ">Своё WS-реле за 30 секунд</SectionTitle>
        <p className="text-[12px] text-ink2 leading-relaxed mb-3 max-w-[70ch]">
          Если P2P не пролезает через NAT, поднимите реле на любом белом хосте и вставьте адрес в режиме
          «WS-реле» на вкладке «Туннель». Клиент подключается к <span className="font-mono text-amber">/tunnel?room=имя</span>.
        </p>
        <div className="relative">
          <pre className="bg-[#0a0f0d] border border-line p-3.5 text-[11px] leading-relaxed font-mono text-ink2 overflow-x-auto">{RELAY_CODE}</pre>
          <div className="absolute top-2.5 right-2.5"><CopyBtn text={RELAY_CODE} label="код" small /></div>
        </div>
      </div>

      <div className="panel p-4" data-rv>
        <SectionTitle n="faq">Вопросы из норы</SectionTitle>
        <div className="flex flex-col gap-2">
          {FAQ.map((f, i) => (
            <details key={i} className="faq border border-line bg-[#0e1512] group">
              <summary className="flex items-center justify-between gap-3 px-3.5 py-3 hover:bg-panel2 transition-colors">
                <span className="text-[13px] font-semibold">{f.q}</span>
                <span className="faq-x text-amber font-mono text-[15px] flex-none">+</span>
              </summary>
              <p className="px-3.5 pb-3.5 text-[12.5px] text-ink2 leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </div>

      <div className="panel-flat p-4 flex items-start gap-3" data-rv>
        <span className="text-amber mt-0.5 flex-none"><Icon d={I.book} size={16} /></span>
        <p className="text-[11.5px] text-ink3 leading-relaxed">
          КРОТ — инструмент доступа к информации для себя и своих устройств. Используется на ваш страх и риск;
          проект не собирает данные: сигналинг передаётся вами лично, трафик шифруется сквозным образом,
          никаких серверов аналитики в этом приложении нет.
        </p>
      </div>
    </div>
  );
}
