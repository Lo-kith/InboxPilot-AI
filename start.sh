#!/usr/bin/env sh
set -eu

ROOT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$ROOT_DIR"

MODE="auto"
ACTION="up"

for arg in "$@"; do
  case "$arg" in
    --local)
      MODE="local"
      ;;
    --docker)
      MODE="docker"
      ;;
    --stop|stop|down)
      ACTION="stop"
      ;;
    --logs|logs)
      ACTION="logs"
      ;;
    --help|-h)
      cat <<'EOF'
InboxPilot AI - Single-command runner

Usage:
  ./start.sh            Start the whole project (uses Docker if running, else local Node.js)
  ./start.sh --docker   Start using Docker Compose (backend + frontend + Ollama)
  ./start.sh --local    Start locally with Node.js (npm run dev)
  ./start.sh --stop     Stop Docker Compose services
  ./start.sh --logs     Follow Docker Compose logs
EOF
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      echo "Run './start.sh --help' for usage." >&2
      exit 1
      ;;
  esac
done

ensure_env_file() {
  if [ ! -f "$ROOT_DIR/backend/.env" ] && [ -f "$ROOT_DIR/.env.example" ]; then
    cp "$ROOT_DIR/.env.example" "$ROOT_DIR/backend/.env"
    echo "[setup] Created backend/.env from .env.example"
  fi
}

detect_compose() {
  if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
    echo "docker compose"
    return 0
  fi
  if command -v docker-compose >/dev/null 2>&1; then
    echo "docker-compose"
    return 0
  fi
  return 1
}

docker_ready() {
  command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1 && detect_compose >/dev/null 2>&1
}

host_ollama_ready() {
  if command -v curl >/dev/null 2>&1; then
    curl -fsS --max-time 2 "http://127.0.0.1:11434/api/tags" >/dev/null 2>&1
    return $?
  fi
  if command -v wget >/dev/null 2>&1; then
    wget -qO- -T 2 "http://127.0.0.1:11434/api/tags" >/dev/null 2>&1
    return $?
  fi
  return 1
}

wait_for_url() {
  url="$1"
  if ! command -v curl >/dev/null 2>&1 && ! command -v wget >/dev/null 2>&1; then
    return 0
  fi
  attempts=30
  i=0
  while [ "$i" -lt "$attempts" ]; do
    if command -v curl >/dev/null 2>&1 && curl -fsS --max-time 2 "$url" >/dev/null 2>&1; then
      return 0
    fi
    if command -v wget >/dev/null 2>&1 && wget -qO- -T 2 "$url" >/dev/null 2>&1; then
      return 0
    fi
    i=$((i + 1))
    sleep 1
  done
  return 1
}

COMPOSE_CMD=""
if COMPOSE_CMD=$(detect_compose 2>/dev/null); then
  :
fi

if [ "$ACTION" = "stop" ]; then
  if [ -z "$COMPOSE_CMD" ]; then
    echo "Docker Compose was not found." >&2
    exit 1
  fi
  $COMPOSE_CMD down
  echo "[docker] Stopped all InboxPilot AI containers."
  exit 0
fi

if [ "$ACTION" = "logs" ]; then
  if [ -z "$COMPOSE_CMD" ]; then
    echo "Docker Compose was not found." >&2
    exit 1
  fi
  exec $COMPOSE_CMD logs -f
fi

ensure_env_file

if [ "$MODE" = "docker" ] || { [ "$MODE" = "auto" ] && docker_ready; }; then
  if ! docker_ready; then
    echo "Docker is not running or Docker Compose is unavailable. Start Docker or run './start.sh --local'." >&2
    exit 1
  fi

  if host_ollama_ready; then
    echo "[docker] Detected running host Ollama on http://localhost:11434; reusing host Ollama."
    DOCKER_OLLAMA_BASE_URL="http://host.docker.internal:11434" $COMPOSE_CMD up --build -d backend frontend
  else
    echo "[docker] Starting full Docker stack (ollama, ollama-init, backend, frontend)..."
    $COMPOSE_CMD up --build -d
  fi

  echo "[docker] Waiting for backend health check..."
  if wait_for_url "http://127.0.0.1:3001/api/health"; then
    echo ""
    echo "InboxPilot AI is running!"
    echo "  Frontend: http://localhost:5173"
    echo "  Backend:  http://localhost:3001/api/health"
    echo "  Stop:     ./start.sh --stop"
    echo "  Logs:     ./start.sh --logs"
  else
    echo "[docker] Containers started, but health check timed out. Inspect logs with: ./start.sh --logs" >&2
    exit 1
  fi
  exit 0
fi

echo "[local] Docker daemon not active; starting locally with Node.js..."
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo "Neither Docker nor Node.js/npm is available. Install Docker or Node.js 20+." >&2
  exit 1
fi

if [ ! -d "$ROOT_DIR/node_modules" ] || [ ! -d "$ROOT_DIR/backend/node_modules" ] || [ ! -d "$ROOT_DIR/frontend/node_modules" ]; then
  echo "[local] Installing dependencies..."
  npm install
fi

echo "[local] Starting frontend (http://localhost:5173) and backend (http://localhost:3001)..."
exec npm run dev
