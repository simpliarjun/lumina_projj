# ==============================================================================
# Lumina Sovereign OS — Multi-Stage Production Dockerfile
# Stage 1: Build React 19 SPA bundle
# Stage 2: Air-gapped Python 3.12 Fast-API Monolith with non-root security
# ==============================================================================

# Stage 1: Frontend SPA Builder
FROM node:20-alpine AS frontend-builder
WORKDIR /build

COPY frontend/package*.json ./
RUN npm ci --silent

COPY frontend/ ./
RUN npm run build

# Stage 2: Production Python Runtime
FROM python:3.12-slim AS runtime

# Install curl for container healthcheck
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Create non-root system user and persistent data directory
RUN groupadd -r lumina && useradd -r -g lumina -u 1000 -m -s /sbin/nologin lumina \
    && mkdir -p /data /app/frontend/dist \
    && chown -R lumina:lumina /data /app

# Install Python dependencies (no heavy torch/opencv required)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy backend source
COPY backend/ ./backend/
COPY run_backend.py .

# Copy built frontend assets from builder stage
COPY --from=frontend-builder --chown=lumina:lumina /build/dist /app/frontend/dist

# Switch to non-root user
USER lumina

# Environment configuration
ENV PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app \
    LUMINIA_DB_PATH=/data/lumina.db \
    LUMINIA_HOST=0.0.0.0 \
    LUMINIA_PORT=8000 \
    LUMINIA_ENV=production

VOLUME ["/data"]
EXPOSE 8000

# Container healthcheck against /api/health
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/api/health || exit 1

# Launch uvicorn production server
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
