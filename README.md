# КРОТ — туннель через транспорты белого списка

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

```
[закрытая сеть] ──DTLS/MQTT/TLS-нора──> [белый домен:443] ──> [выход] ──> мировой интернет
```

## Возможности

- **P2P-мост из браузера**: WebRTC DataChannel (DTLS-SRTP, сквозное шифрование),
  сигналинг одной строкой — копирование, QR-код или ссылка `#s=…&as=exit`
- **Выходной узел «Мост»**: исполняет HTTP-запросы на свободной стороне,
  возвращает статус/заголовки/тело; консоль запросов с журналом
- **WS-реле** для глухих NAT + готовый сервер [`relay/`](./relay) (systemd, nginx-TLS)
- **Телеметрия**: задержка (пинг 2.5 с, спарклайн), счётчики трафика, живой журнал
- **Пресеты**: генератор конфигов нативных транспортов с импортом в клиенты
- **Документация**: руководства пользователя и администратора, печать в PDF

## Быстрый старт

```bash
npm install
npm run dev        # веб-клиент: http://localhost:5173
```

1. Вкладка **Туннель** → «Создать вызов» → передайте строку `CALL` на вторую машину.
2. Вкладка **Мост** → вставьте `CALL` → «Принять выход» → верните `ANSWER`.
3. Клиент: «Принять ответ» → статус **В ЭФИРЕ** → консоль запросов активна.

Подробности — [`docs/user-guide.md`](./docs/user-guide.md) и вкладка «Руководство».

## Структура репозитория

```
├── src/                    # веб-клиент (React 18 + Vite + Tailwind v4)
│   ├── lib/                #   webrtc.ts · tunnel.ts (протокол) · presets.ts
│   └── components/         #   туннель, мост, консоль, пресеты, телеметрия, руководство, файлы
├── relay/                  # автономное WS-реле: server.js, systemd, nginx
├── docs/                   # user-guide.md · admin-guide.md
├── examples/               # конфиги: vk-turn, csqtt, mosquitto, olcrtc
├── scripts/                # setup.sh (развёртывание) · watchdog.sh (cron)
├── SECURITY.md             # модель угроз, сообщение об уязвимостях
└── CHANGELOG.md
```

## Реле для продакшена

```bash
sudo bash scripts/setup.sh          # копирует, ставит зависимости, включает systemd
# клиент подключается: wss://ваш-домен/tunnel?room=уникальное-имя
```

Без состояния, ~15 МБ RAM / 100 пар, TLS через nginx ([конфиг](./relay/nginx.conf.example)),
надзор — [`scripts/watchdog.sh`](./scripts/watchdog.sh) в cron. Подробнее:
[`relay/README.md`](./relay/README.md), [`docs/admin-guide.md`](./docs/admin-guide.md).

## Нативные транспорты

| клиент | транспорт | маскировка |
|---|---|---|
| [proxy-turn-vk-android](https://github.com/amurcanov/proxy-turn-vk-android) | TURN/TLS 443 | медиа-поток VK |
| [csqtt](https://github.com/amurcanov/csqtt) | MQTT-TLS 8883 | IoT-телеметрия |
| [olcrtc](https://github.com/openlibrecommunity/olcrtc) | WebRTC + свой сигналинг | медиа-звонок |

Примеры конфигов — [`examples/`](./examples); вкладка «Пресеты» генерирует их из ваших полей.

## Документация

- [Руководство пользователя](./docs/user-guide.md) — старт, транспорты, смартфон, FAQ, траблшутинг
- [Руководство администратора](./docs/admin-guide.md) — протокол, реле, TURN, мониторинг, ранбук
- [Политика безопасности](./SECURITY.md) · [История версий](./CHANGELOG.md)

## Безопасность

DataChannel защищён DTLS-SRTP: ключи не покидают устройства, посредники видят шифротекст.
Реле — транзит в TLS (`wss`), тела запросов не логируются. Доверяйте своему выходному узлу:
он видит адреса запросов. Не принимайте offer-ссылки от незнакомцев.

## Лицензия и дисклеймер

[MIT](./LICENSE) © 2026 istie22. КРОТ — инструмент доступа к информации на собственных
устройствах; ответственность за применение несёт оператор.
