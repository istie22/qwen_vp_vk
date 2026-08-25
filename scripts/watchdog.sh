#!/usr/bin/env bash
# watchdog.sh — перезапускает krot-relay, если порт молчит.
# cron:  */1 * * * *  /opt/krot/scripts/watchdog.sh 8787
PORT="${1:-8787}"

if ! (exec 3<>"/dev/tcp/127.0.0.1/${PORT}") 2>/dev/null; then
  systemctl restart krot-relay
  logger -t krot "watchdog: порт ${PORT} молчал — krot-relay перезапущен"
  echo "$(date -Iseconds) restart: порт ${PORT} молчал" >&2
else
  exec 3>&- 3<&-
fi
