#!/usr/bin/env bash
set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'
BOLD='\033[1m'

echo -e "${BLUE}${BOLD}======================================================${NC}"
echo -e "${BLUE}${BOLD}   Luminia Sovereign OS - Production Launcher          ${NC}"
echo -e "${BLUE}${BOLD}======================================================${NC}"

echo -e "\n${BLUE}ℹ Building and starting Docker containers in detached mode...${NC}"
docker-compose up -d --build

echo -e "\n${GREEN}✓ Containers successfully launched!${NC}"
echo -e "\n${BLUE}======================================================${NC}"
echo -e "${BOLD}Luminia OS is now active and isolated.${NC}"
echo -e "Access the OS at: ${GREEN}${BOLD}http://localhost${NC}"
echo -e "${BLUE}======================================================${NC}"
