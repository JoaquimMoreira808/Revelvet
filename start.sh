#!/bin/bash
# ═══════════════════════════════════════════════════════════════
#  Faceless — Start All Services
#  PAL Executor (Python:3002) + npm run dev (Vite:3000 + Bun:3001)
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
  wait $PID_PAL 2>/dev/null
  echo -e "${GREEN}Tudo encerrado.${NC}"
  exit 0
}

trap cleanup SIGINT SIGTERM

# Mata processos presos nas portas (se houver)
echo -e "${YELLOW}Liberando portas 3001 e 3002...${NC}"
lsof -ti :3001 -ti :3002 | xargs kill -9 2>/dev/null || true
sleep 1

echo -e "${CYAN}═══════════════════════════════════════════════${NC}"
echo -e "${CYAN}  Faceless Multi-Agent System — Starting...${NC}"
echo -e "${CYAN}═══════════════════════════════════════════════${NC}"
echo ""

# 1. PAL Executor (Python)
echo -e "${YELLOW}[1/2]${NC} Iniciando PAL Executor (Python → :3002)..."
source "$PYTHON_DIR/venv/bin/activate"
python "$PYTHON_DIR/main.py" &
PID_PAL=$!
sleep 2

# 2. bun run dev (Vite + Bun via concurrently)
echo -e "${YELLOW}[2/2]${NC} Iniciando Vite + Bun Server (bun run dev)..."
echo ""
echo -e "${GREEN}═══════════════════════════════════════════════${NC}"
echo -e "${GREEN}  PAL Executor  → http://localhost:3002${NC}"
echo -e "${GREEN}  Bun Server    → http://localhost:3001${NC}"
echo -e "${GREEN}  Frontend      → http://localhost:3000${NC}"
echo -e "${GREEN}═══════════════════════════════════════════════${NC}"
echo -e "${YELLOW}  Ctrl+C para encerrar tudo.${NC}"
echo ""

# bun run dev roda em foreground (o concurrently cuida do Vite + Bun)
cd "$PROJECT_DIR"
bun run dev
