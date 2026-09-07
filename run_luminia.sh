#!/usr/bin/env bash
set -e

# Luminia OS - Local-First Sovereign AI Desktop System Launcher
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
cd "$DIR"

echo "=========================================================="
echo "⚡ Starting Luminia OS (Local-First Sovereign AI System) ⚡"
echo "=========================================================="

# Check Python virtual environment
if [ ! -d "$DIR/venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv "$DIR/venv"
    "$DIR/venv/bin/pip install -r requirements.txt"
fi

# Ensure database is initialized
echo "Initializing SQLite Database and AI Models..."
PYTHONPATH="$DIR" "$DIR/venv/bin/python" "$DIR/backend/db.py"

# Build frontend if dist does not exist
if [ ! -d "$DIR/frontend/dist" ]; then
    echo "Building frontend bundle..."
    cd "$DIR/frontend"
    npm install
    npm run build
    cd "$DIR"
fi

echo "----------------------------------------------------------"
echo "✨ Luminia OS is running!"
echo "👉 Web App URL:      http://localhost:8000"
echo "👉 Vite Dev Server:  http://localhost:5173 (optional dev mode)"
echo "👉 OpenAPI Docs:     http://localhost:8000/docs"
echo "🔒 Mode:             100% Air-Gapped Local Inference"
echo "----------------------------------------------------------"
echo "Press Ctrl+C to stop."

# Start backend server (serves both API and frontend bundle)
PYTHONPATH="$DIR" "$DIR/venv/bin/python" -m uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
