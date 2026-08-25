/* ── пресеты нативных транспортов белого списка ─────────────── */

export interface PresetField { key: string; label: string; def: string; ph: string }
export interface Preset {
  id: string;
  mark: string;
  name: string;
  transport: string;
  mask: string;
  desc: string;
  reliability: number; // 0..5
  speed: number;       // 0..5
  file: string;
  repo: string;
  repoUrl: string;
  fields: PresetField[];
  build: (v: Record<string, string>) => { name: string; content: string };
}

export const PRESETS: Preset[] = [
  {
    id: "vkturn",
    mark: "VK",
    name: "VK TURN-туннель",
    transport: "TURN/TLS 443",
    mask: "медиа-поток VK Звонков",
    desc: "Android-клиент proxy-turn-vk-android провозит трафик под видом TURN-медиа звонков ВКонтакте: белый SNI, порт 443, поведение штатного приложения. Самый живучий вариант под фильтрами Рунета.",
    reliability: 5,
    speed: 3,
    file: ".conf",
    repo: "amurcanov/proxy-turn-vk-android",
    repoUrl: "https://github.com/amurcanov/proxy-turn-vk-android/releases",
    fields: [
      { key: "host", label: "TURN-хост", def: "turn.vk-media.example", ph: "turn.vk-media.example" },
      { key: "sni", label: "SNI-маска", def: "vk.com", ph: "vk.com" },
      { key: "user", label: "логин", def: "krot", ph: "krot" },
      { key: "pass", label: "секрет", def: "", ph: "••••••••" },
    ],
    build: (v) => ({
      name: "krot-vk-turn.conf",
      content: `# krot-vk-turn.conf — импорт: proxy-turn-vk-android → Settings → Import
{
  "transport": "vk-turn",
  "turn": "turns:${v.host || "turn.vk-media.example"}:443?transport=tcp",
  "username": "${v.user || "krot"}",
  "credential": "${v.pass || "СЛОЖНЫЙ_СЕКРЕТ"}",
  "sni": "${v.sni || "vk.com"}",
  "dns": "1.1.1.1",
  "split": ["*"],
  "mtu": 1200
}
`,
    }),
  },
  {
    id: "csqtt",
    mark: "MQ",
    name: "csqtt · MQTT-нора",
    transport: "MQTT-TLS 8883",
    mask: "IoT-телеметрия",
    desc: "csqtt туннелирует трафик через брокер MQTT поверх TLS. Порт 8883 и профиль «телеметрия устройств» почти всюду в белых списках; канал шифруется AES-256 с ключом на пару.",
    reliability: 4,
    speed: 4,
    file: ".env",
    repo: "amurcanov/csqtt",
    repoUrl: "https://github.com/amurcanov/csqtt",
    fields: [
      { key: "broker", label: "брокер", def: "mqtts://broker.example.com:8883", ph: "mqtts://broker.example.com:8883" },
      { key: "topic", label: "префикс топиков", def: "krot/nora-42", ph: "krot/nora-42" },
      { key: "role", label: "роль", def: "client", ph: "client | exit" },
      { key: "key", label: "AES-ключ (64 hex)", def: "", ph: "openssl rand -hex 32" },
    ],
    build: (v) => ({
      name: "krot-csqtt.env",
      content: `# krot-csqtt.env — переменные клиента csqtt
KROT_BROKER=${v.broker || "mqtts://broker.example.com:8883"}
KROT_TOPIC_IN=${v.topic || "krot/nora-42"}/in
KROT_TOPIC_OUT=${v.topic || "krot/nora-42"}/out
KROT_AES_KEY=${v.key || "0000000000000000000000000000000000000000000000000000000000000000"}
KROT_ROLE=${v.role || "client"}
`,
    }),
  },
  {
    id: "olcrtc",
    mark: "RT",
    name: "olcrtc · WebRTC-сигналинг",
    transport: "WebRTC / wss",
    mask: "медиа-звонок",
    desc: "Самоподнятый сигналинг из проекта openlibrecommunity: клиенты соединяются WebRTC через ваш домен, SNI маскируется под разрешённый медиа-сервис. Полный контроль инфраструктуры, P2P-скорость.",
    reliability: 4,
    speed: 5,
    file: ".env",
    repo: "openlibrecommunity/olcrtc",
    repoUrl: "https://github.com/openlibrecommunity/olcrtc",
    fields: [
      { key: "host", label: "домен сигналинга", def: "rtc.example.com", ph: "rtc.example.com" },
      { key: "sni", label: "SNI-маска", def: "media.example-cdn.com", ph: "media.example-cdn.com" },
      { key: "room", label: "комната", def: "krot-nora-42", ph: "krot-nora-42" },
      { key: "role", label: "роль", def: "client", ph: "client | exit" },
    ],
    build: (v) => ({
      name: "krot-olcrtc.env",
      content: `# krot-olcrtc.env — переменные клиента olcrtc
SIGNALING_URL=wss://${v.host || "rtc.example.com"}/signaling
SNI=${v.sni || "media.example-cdn.com"}
ROOM=${v.room || "krot-nora-42"}
ROLE=${v.role || "client"}
`,
    }),
  },
];

export function downloadText(name: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
