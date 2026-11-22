#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
if [[ ${1:-} == --help && $# == 1 ]]; then
  printf 'Usage: [SPIDERWALL_ADMIN_PORT=8000] [SPIDERWALL_ADMIN_BIND=127.0.0.1] ./install.sh [--acme]\n'
  exit 0
fi
acme=false
if [[ ${1:-} == --acme ]]; then
  acme=true
  shift
fi
if (( $# != 0 )); then
  printf 'Run ./install.sh --help for usage.\n' >&2
  exit 2
fi
if ! docker compose version >/dev/null 2>&1 || ! docker info >/dev/null 2>&1; then
  printf 'Install Docker Engine and Compose 2.24.4 or newer, then run with Docker access.\n' >&2
  exit 1
fi

settings=.env.vps
if [[ ! -e $settings ]]; then
  admin_port=${SPIDERWALL_ADMIN_PORT:-8000}
  admin_bind=${SPIDERWALL_ADMIN_BIND:-127.0.0.1}
  if [[ ! $admin_port =~ ^[1-9][0-9]{0,4}$ ]] || (( admin_port > 65535 || admin_port == 80 || admin_port == 443 )); then
    printf 'Choose an admin port from 1 to 65535 other than 80 or 443.\n' >&2
    exit 2
  fi
  if [[ ! $admin_bind =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ || $admin_bind == 0.0.0.0 ]]; then
    printf 'Choose a specific IPv4 address for the admin listener.\n' >&2
    exit 2
  fi
  IFS=. read -r -a octets <<<"$admin_bind"
  for octet in "${octets[@]}"; do
    if [[ $octet != 0 && $octet == 0* ]] || (( 10#$octet > 255 )); then
      printf 'Invalid IPv4 address: %s\n' "$admin_bind" >&2
      exit 2
    fi
  done
  jwt=$(openssl rand -hex 32)
  database=$(openssl rand -hex 32)
  redis=$(openssl rand -hex 32)
  (
    umask 077
    set -o noclobber
    cat >"$settings" <<EOF
DASHBOARD_HOST=$admin_bind
FRONTEND_URL=http://$admin_bind:$admin_port
SPIDERWALL_ADMIN_BIND=$admin_bind
SPIDERWALL_ADMIN_PORT=$admin_port
JWT_SECRET_KEY=$jwt
SPIDERWALL_DB_PASSWORD=$database
SPIDERWALL_REDIS_PASSWORD=$redis
WAF_LOG_RETENTION_DAYS=30
EOF
  )
fi

compose=(docker compose --project-name spiderwall-vps --env-file "$settings"
  -f docker-compose.yml -f docker-compose.production.yml -f docker-compose.vps.yml)
if $acme; then
  compose+=(-f docker-compose.acme.yml)
fi
"${compose[@]}" config --quiet
"${compose[@]}" --progress plain up -d --build
"${compose[@]}" ps
port=$("${compose[@]}" port proxy 8000)
printf '\nDashboard listener: http://%s\n' "$port"
if [[ $port == 127.0.0.1:* ]]; then
  printf 'From your computer, run: ssh -N -L %s:%s USER@VPS_IP\n' "${port##*:}" "$port"
  printf 'Open http://%s while the tunnel is running.\n' "$port"
fi
