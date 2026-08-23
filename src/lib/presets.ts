// Пресеты «белых» транспортов и генераторы конфигов для нативных клиентов:
// amurcanov/proxy-turn-vk-android, amurcanov/csqtt, openlibrecommunity/olcrtc.

export interface Preset {
  id: string;
  mark: string;          // короткий знак для плитки
  name: string;
  transport: string;     // что видит DPI
  repo: string;
  repoUrl: string;
  desc: string;
  mask: string;          // под что маскируется трафик
  reliability: number;   // 0..5 — живучесть под блокировками
  speed: number;         // 0..5
  file: string;          // имя генерируемого конфига
  build: (v: Record<string, string>) => { name: string; content: string };
  fields: { key: string; label: string; ph: string; def: string }[];
}

export const PRESETS: Preset[] = [
  {
    id: "vkturn",
    mark: "VK",
    name: "VK TURN · Android",
    transport: "TURN over TCP/443",
    repo: "amurcanov/proxy-turn-vk-android",
    repoUrl: "https://github.com/amurcanov/proxy-turn-vk-android/releases",
    desc: "Android-клиент, поднимающий VPN-туннель через TURN-серверы инфраструктуры VK. Трафик неотличим от звонков VK — домен и порт из белого списка.",
    mask: "звонки и медиа VK",
    reliability: 5,
    speed: 4,
    file: "vkturn.txt",
    fields: [
      { key: "host", label: "TURN-хост", ph: "turn.vk.team", def: "turn.vk.team" },
      { key: "port", label: "Порт", ph: "443", def: "443" },
      { key: "user", label: "Логин (из аккаунта VK)", ph: "17xxxxxxxxx", def: "" },
      { key: "pass", label: "Ключ сессии", ph: "hex-ключ", def: "" },
    ],
    build: (v) => ({
      name: "vkturn.txt",
      content: [
        `# Конфиг для proxy-turn-vk-android (https://github.com/amurcanov/proxy-turn-vk-android)`,
        `# Импортировать: приложение → «+» → «Импорт из файла» → выбрать этот файл.`,
        `turn://${v.host || "turn.vk.team"}:${v.port || "443"}?transport=tcp#krot-vk`,
        `username=${v.user || "<номер_vk>"}`,
        `credential=${v.pass || "<ключ_сессии>"}`,
        `mode=vpn`,
        `fallback=direct`,
      ].join("\n"),
    }),
  },
  {
    id: "csqtt",
    mark: "MQ",
    name: "csqtt · MQTT-туннель",
    transport: "MQTT over WSS/443",
    repo: "amurcanov/csqtt",
    repoUrl: "https://github.com/amurcanov/csqtt",
    desc: "Туннель поверх MQTT-брокера с AES-шифрованием полезной нагрузки. Брокер можно поднять на любом «белом» хосте или использовать публичный с TLS.",
    mask: "телеметрия MQTT / IoT",
    reliability: 4,
    speed: 3,
    file: "csqtt.json",
    fields: [
      { key: "broker", label: "Брокер", ph: "mqtts://broker.example:8883", def: "mqtts://broker.example:8883" },
      { key: "topic", label: "Префикс топика", ph: "krot/tun", def: "krot/tun" },
      { key: "key", label: "AES-ключ (32 байта hex)", ph: "0011…ff", def: "" },
      { key: "mtu", label: "Размер кадра", ph: "1200", def: "1200" },
    ],
    build: (v) => ({
      name: "csqtt.json",
      content: JSON.stringify(
        {
          app: "csqtt",
          schema: 2,
          broker: v.broker || "mqtts://broker.example:8883",
          topic_prefix: v.topic || "krot/tun",
          cipher: "aes-256-gcm",
          key_hex: v.key || "",
          mtu: Number(v.mtu) || 1200,
          keepalive_s: 25,
          comment: "Импорт: csqtt → настройки → «Импорт конфига».",
        },
        null,
        2,
      ),
    }),
  },
  {
    id: "olcrtc",
    mark: "RT",
    name: "olcrtc · WebRTC-реле",
    transport: "SRTP/UDP 443",
    repo: "openlibrecommunity/olcrtc",
    repoUrl: "https://github.com/openlibrecommunity/olcrtc",
    desc: "Комьюнити-реле на WebRTC: трафик выглядит как медиа-звонок. Тот же принцип, что встроенный P2P-мост КРОТа, но с публичными узлами сообщества.",
    mask: "видеозвонок WebRTC",
    reliability: 4,
    speed: 5,
    file: "olcrtc.json",
    fields: [
      { key: "room", label: "Имя комнаты", ph: "krot-01", def: "krot-01" },
      { key: "relay", label: "Реле (опционально)", ph: "relay.example.org", def: "" },
      { key: "pin", label: "PIN комнаты", ph: "4-6 цифр", def: "" },
    ],
    build: (v) => ({
      name: "olcrtc.json",
      content: JSON.stringify(
        {
          app: "olcrtc",
          room: v.room || "krot-01",
          relay_host: v.relay || "",
          pin: v.pin || "",
          stun: ["stun:stun.l.google.com:19302"],
          e2ee: true,
          comment: "https://github.com/openlibrecommunity/olcrtc",
        },
        null,
        2,
      ),
    }),
  },
  {
    id: "front",
    mark: "CD",
    name: "CDN-фронты · VK / Max / WB",
    transport: "TLS 1.3 / 443",
    repo: "домены из белого списка",
    repoUrl: "https://github.com/amurcanov/proxy-turn-vk-android",
    desc: "Шаблон для domain-fronting поверх CDN разрешённых сервисов: клиент открывает TLS к «белому» SNI, а внутри — ваш туннель. Заполните фронты из сниффа собственных приложений.",
    mask: "статика wildberries / медиа max",
    reliability: 3,
    speed: 4,
    file: "fronts.json",
    fields: [
      { key: "sni", label: "Белый SNI", ph: "catalog.cdn.example", def: "" },
      { key: "host", label: "Внутренний Host", ph: "tunnel.example.org", def: "" },
      { key: "path", label: "Путь-рукопожатие", ph: "/api/v1/s", def: "/api/v1/s" },
    ],
    build: (v) => ({
      name: "fronts.json",
      content: JSON.stringify(
        {
          app: "krot-fronts",
          fronts: [{ sni: v.sni || "", host: v.host || "", path: v.path || "/api/v1/s" }],
          tls: { min: "1.3", alpn: ["h2", "http/1.1"] },
          comment: "SNI-фронты сверяйте с актуальными списками разрешённых доменов.",
        },
        null,
        2,
      ),
    }),
  },
];

export function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: "application/octet-stream;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
