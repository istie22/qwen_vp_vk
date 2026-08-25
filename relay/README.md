# krot-relay

Транзитное WebSocket-реле протокола КРОТ. Без состояния: держит пары
`room -> [client, exit]` и пересылает JSON-фреймы (`req/res/ping/pong/bye`),
рукопожатие `hello/welcome` замыкает внутри пары. Тела запросов не логируются.

## Запуск

```bash
cd relay
npm install
npm start
# krot-relay v0.9.0 · ws://0.0.0.0:8787/tunnel?room=<имя>
```

## Переменные окружения

| переменная        | по умолчанию | назначение                          |
|-------------------|--------------|-------------------------------------|
| `PORT`            | `8787`       | TCP-порт                            |
| `WS_PATH`         | `/tunnel`    | путь эндпоинта                      |
| `MAX_ROOMS`       | `256`        | лимит одновременных комнат          |
| `IDLE_TIMEOUT_MS` | `3600000`    | уборка простаивающих комнат, мс     |

## Продакшен

1. **systemd**: `sudo cp krot-relay.service /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now krot-relay`
   (поправьте путь к `server.js` в юните).
2. **TLS**: nginx-конфиг из `nginx.conf.example` — обязательно `wss`, домен из белого списка,
   `proxy_read_timeout 3600s` для длинных сессий.
3. **Надзор**: cron-задача `scripts/watchdog.sh` из корня репозитория.

Клиент подключается адресом `wss://relay.example.com/tunnel?room=нора-42` —
вкладка «Туннель» → транспорт «WS-реле» в веб-клиенте.
