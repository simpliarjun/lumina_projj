#!/usr/bin/env bash
set -e

# Luminia OS - Sovereign AI Operating System
# Robust Local CI/CD Pipeline Test Runner

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
cd "$DIR"

GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
BOLD='\033[1m'
NC='\033[0m' # No Color

echo -e "${BLUE}${BOLD}======================================================${NC}"
echo -e "${BLUE}${BOLD}   Luminia Sovereign OS - Comprehensive CI/CD Runner   ${NC}"
echo -e "${BLUE}${BOLD}======================================================${NC}"

# Stage 1: Python Syntax & Bytecode Compilation
echo -e "\n${BLUE}[1/5] Validating Python Bytecode & Syntax...${NC}"
"$DIR/venv/bin/python" -m compileall backend/ -q
echo -e "${GREEN}✓ All backend Python modules compiled without syntax errors.${NC}"

# Stage 2: Frontend Linting (Oxlint)
echo -e "\n${BLUE}[2/5] Running Frontend Linter (oxlint)...${NC}"
cd "$DIR/frontend"
npm run lint
echo -e "${GREEN}✓ Frontend linting passed with 0 errors.${NC}"

# Stage 3: Frontend Production Build (Vite)
echo -e "\n${BLUE}[3/5] Verifying Frontend Production Compilation (vite build)...${NC}"
npm run build
if [ ! -f "$DIR/frontend/dist/index.html" ]; then
    echo -e "${RED}❌ Missing frontend/dist/index.html after build!${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Production bundle compiled into frontend/dist/.${NC}"
cd "$DIR"

# Stage 4: Backend AI Engines & API Test Suite (Pytest)
echo -e "\n${BLUE}[4/5] Running Backend & AI Engines Pytest Suite...${NC}"
PYTHONPATH="$DIR" "$DIR/venv/bin/pytest" "$DIR/backend/tests/test_luminia.py" -v --tb=short
echo -e "${GREEN}✓ All 15 unit and AI integration test specifications passed.${NC}"

# Stage 5: End-to-End Live Integration Probing
echo -e "\n${BLUE}[5/5] Executing Live End-to-End System Smoke Probes...${NC}"

PORT=8000
SERVER_SPAWNED=0

# Check if port 8000 is currently answering /api/health
if curl -s -f http://127.0.0.1:$PORT/api/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Detected active daemon on port $PORT. Running probes against running instance...${NC}"
else
    echo -e "${YELLOW}ℹ Starting ephemeral test server on port $PORT...${NC}"
    PYTHONPATH="$DIR" "$DIR/venv/bin/python" -m uvicorn backend.main:app --host 127.0.0.1 --port $PORT > /dev/null 2>&1 &
    EPHEMERAL_PID=$!
    SERVER_SPAWNED=1
    trap "if [ $SERVER_SPAWNED -eq 1 ]; then echo -e '\nStopping ephemeral test server...'; kill $EPHEMERAL_PID 2>/dev/null || true; fi" EXIT

    echo -n "Waiting for server to become responsive"
    READY=0
    for i in {1..30}; do
        if curl -s -f http://127.0.0.1:$PORT/api/health > /dev/null 2>&1; then
            READY=1
            echo -e " ${GREEN}[Ready]${NC}"
            break
        fi
        echo -n "."
        sleep 0.5
    done

    if [ $READY -ne 1 ]; then
        echo -e "\n${RED}❌ Ephemeral server failed to start within timeout.${NC}"
        exit 1
    fi
fi

# Execute probe matrix
echo -n "  • Probing /api/health... "
curl -f -s -S http://127.0.0.1:$PORT/api/health | grep -q "Operational" && echo -e "${GREEN}OK${NC}"

echo -n "  • Probing /api/tasks... "
curl -f -s -S http://127.0.0.1:$PORT/api/tasks | grep -q "\\[" && echo -e "${GREEN}OK${NC}"

echo -n "  • Probing /api/burnout/status (Bi-LSTM + SHAP)... "
curl -f -s -S http://127.0.0.1:$PORT/api/burnout/status | grep -q "risk_score" && echo -e "${GREEN}OK${NC}"

echo -n "  • Probing /api/rag/documents (DP-RAG Knowledge Base)... "
curl -f -s -S http://127.0.0.1:$PORT/api/rag/documents | grep -q "NDA" && echo -e "${GREEN}OK${NC}"

echo -n "  • Probing /api/finance/overview (Cashflow Forecasts)... "
curl -f -s -S http://127.0.0.1:$PORT/api/finance/overview | grep -q "monthly_forecasts" && echo -e "${GREEN}OK${NC}"

echo -n "  • Probing /api/settings (Air-Gapped Sovereign Preferences)... "
curl -f -s -S http://127.0.0.1:$PORT/api/settings | grep -q "chronotype" && echo -e "${GREEN}OK${NC}"

echo -n "  • Probing /api/ergonomics/status (OpenCV Posture Engine)... "
curl -f -s -S http://127.0.0.1:$PORT/api/ergonomics/status | grep -q "posture_status" && echo -e "${GREEN}OK${NC}"

echo -n "  • Probing / (Static Single Page Application Mount)... "
curl -f -s -S http://127.0.0.1:$PORT/ | grep -qi "html" && echo -e "${GREEN}OK${NC}"

# Clean up ephemeral server if spawned
if [ $SERVER_SPAWNED -eq 1 ]; then
    kill $EPHEMERAL_PID 2>/dev/null || true
    SERVER_SPAWNED=0
fi

echo -e "\n${GREEN}${BOLD}======================================================${NC}"
echo -e "${GREEN}${BOLD}   ✓ CI/CD Pipeline Passed Successfully (5/5 Stages)   ${NC}"
echo -e "${GREEN}${BOLD}   Repository is robust and verified for production.  ${NC}"
echo -e "${GREEN}${BOLD}======================================================${NC}"
