#!/bin/bash
# ═══════════════════════════════════════════════════════════════
#  Faceless — Start All Services
#  ngrok + PAL Executor (Python:3002) + npm run dev (Vite:3000 + Bun:3001)
# ═══════════════════════════════════════════════════════════════

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
PYTHON_DIR="$PROJECT_DIR/server/python-executor"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m'

cleanup() {
  echo ""
  echo -e "${YELLOW}Encerrando todos os serviços...${NC}"
  kill $PID_PAL 2>/dev/null
  kill $PID_NGROK 2>/dev/null
  wait $PID_PAL 2>/dev/null
  wait $PID_NGROK 2>/dev/null
  echo -e "${GREEN}Tudo encerrado.${NC}"
  exit 0
}

trap cleanup SIGINT SIGTERM

# Carrega variáveis do .env
if [ -f "$PROJECT_DIR/.env" ]; then
  export $(grep -v '^#' "$PROJECT_DIR/.env" | xargs)
fi

# Mata processos presos nas portas (se houver)
echo -e "${YELLOW}Liberando portas 3001 e 3002...${NC}"
lsof -ti :3001 -ti :3002 | xargs kill -9 2>/dev/null || true
sleep 1

echo -e "${CYAN}═══════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Faceless Multi-Agent System — Starting...${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════${NC}"
echo ""

# 0. ngrok
echo -e "${YELLOW}[0/3]${NC} Iniciando ngrok (→ :3001)..."
ngrok http 3001 --log=stdout > /tmp/ngrok.log 2>&1 &
PID_NGROK=$!
sleep 3

# Pega a URL pública e registra o webhook do Telegram
NGROK_URL=$(curl -s http://localhost:4040/api/tunnels | grep -o '"public_url":"https://[^"]*"' | head -1 | cut -d'"' -f4)
if [ -n "$NGROK_URL" ] && [ -n "$TELEGRAM_BOT_TOKEN" ]; then
  WEBHOOK_URL="$NGROK_URL/api/telegram/webhook"
  curl -s "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook?url=${WEBHOOK_URL}" > /dev/null
  echo -e "${GREEN}  Telegram Webhook → $WEBHOOK_URL${NC}"
else
  echo -e "${YELLOW}  ngrok ou TELEGRAM_BOT_TOKEN não disponível, webhook não registrado.${NC}"
fi

# 1. PAL Executor (Python)
echo -e "${YELLOW}[1/3]${NC} Iniciando PAL Executor (Python → :3002)..."
source "$PYTHON_DIR/venv/bin/activate"
python "$PYTHON_DIR/main.py" &
PID_PAL=$!
sleep 2

# 2. bun run dev (Vite + Bun via concurrently)
echo -e "${YELLOW}[2/3]${NC} Iniciando Vite + Bun Server (bun run dev)..."
echo ""
echo -e "${GREEN}═══════════════════════════════════════════════${NC}"
echo -e "${GREEN}  PAL Executor  → http://localhost:3002${NC}"
echo -e "${GREEN}  Bun Server    → http://localhost:3001${NC}"
echo -e "${GREEN}  Frontend      → http://localhost:3000${NC}"
echo -e "${GREEN}  ngrok         → $NGROK_URL${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════${NC}"
echo -e "${YELLOW}  Ctrl+C para encerrar tudo.${NC}"
echo ""

cd "$PROJECT_DIR"
bun run dev
