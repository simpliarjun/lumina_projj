#!/usr/bin/env bash
set -e

# Luminia OS - Local CI/CD Pipeline Test Runner
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
cd "$DIR"

GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}====================================================${NC}"
echo -e "${BLUE}  Running Luminia CI/CD Test & Validation Pipeline  ${NC}"
echo -e "${BLUE}====================================================${NC}"

# Stage 1: Frontend Linting
echo -e "\n${BLUE}[1/4] Running Frontend Linter (oxlint)...${NC}"
cd "$DIR/frontend"
npm run lint
echo -e "${GREEN}✓ Frontend linting passed with 0 errors.${NC}"

# Stage 2: Frontend Production Build
echo -e "\n${BLUE}[2/4] Verifying Frontend Production Build (vite)...${NC}"
npm run build
echo -e "${GREEN}✓ Frontend bundle compiled successfully.${NC}"
cd "$DIR"

# Stage 3: Database & Backend Pytest
echo -e "\n${BLUE}[3/4] Running Backend Pytest Suite...${NC}"
PYTHONPATH="$DIR" "$DIR/venv/bin/python" "$DIR/backend/db.py"
PYTHONPATH="$DIR" "$DIR/venv/bin/pytest" "$DIR/backend/tests/test_luminia.py" -v
echo -e "${GREEN}✓ All Backend ML & API unit tests passed.${NC}"

# Stage 4: Smoke Test Live Integration
echo -e "\n${BLUE}[4/4] Verifying Live Endpoint Health...${NC}"
HEALTH_RES=$(curl -s http://127.0.0.1:8000/api/health || true)
if [[ "$HEALTH_RES" == *"Operational"* ]]; then
    echo -e "${GREEN}✓ Live API Server is active and responding: ${HEALTH_RES}${NC}"
else
    echo -e "${BLUE}ℹ Starting temporary test server for smoke check...${NC}"
    PYTHONPATH="$DIR" "$DIR/venv/bin/python" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 > /dev/null 2>&1 &
    TEMP_PID=$!
    sleep 2
    curl -f -s http://127.0.0.1:8000/api/health > /dev/null
    kill $TEMP_PID || true
    echo -e "${GREEN}✓ Ephemeral server smoke check passed.${NC}"
fi

echo -e "\n${GREEN}====================================================${NC}"
echo -e "${GREEN}  ✓ CI/CD Pipeline Completed Successfully!         ${NC}"
echo -e "${GREEN}  Ready for production deployment and PR merging.  ${NC}"
echo -e "${GREEN}====================================================${NC}"
