#!/usr/bin/env bash
# setup.sh — разворачивает krot-relay как systemd-сервис (Debian/Ubuntu)
# Запуск: sudo bash scripts/setup.sh
set -euo pipefail

APP_DIR="/opt/krot"
SERVICE="krot-relay"
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

[[ $EUID -eq 0 ]] || { echo "нужен root: sudo bash scripts/setup.sh"; exit 1; }
command -v node >/dev/null || { echo "node не найден (нужен >= 18): apt install nodejs npm"; exit 1; }

echo "==> копируем код в ${APP_DIR}"
mkdir -p "${APP_DIR}"
cp -r "${REPO_DIR}/relay/." "${APP_DIR}/relay/"

echo "==> ставим зависимости"
(cd "${APP_DIR}/relay" && npm install --omit=dev)

if ! id krot >/dev/null 2>&1; then
  echo "==> создаём пользователя krot"
  useradd --system --no-create-home --shell /usr/sbin/nologin krot
fi
chown -R krot:krot "${APP_DIR}"

echo "==> ставим systemd-юнит"
cp "${APP_DIR}/relay/krot-relay.service" /etc/systemd/system/${SERVICE}.service
systemctl daemon-reload
systemctl enable --now ${SERVICE}

sleep 1
systemctl is-active ${SERVICE} >/dev/null && echo "==> OK: ${SERVICE} запущен (порт 8787)" \
  || { echo "==> ОШИБКА: сервис не поднялся, смотрите: journalctl -u ${SERVICE} -n 30"; exit 1; }

cat <<'EOF'

Дальше:
  1. TLS: скопируйте relay/nginx.conf.example в /etc/nginx/conf.d/,
     подставьте домен и сертификаты, nginx -t && systemctl reload nginx
  2. Надзор: (crontab -e)  */1 * * * *  /opt/krot/scripts/watchdog.sh
  3. Клиент: wss://ваш-домен/tunnel?room=уникальное-имя
EOF
