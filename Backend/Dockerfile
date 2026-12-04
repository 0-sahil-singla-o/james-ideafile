# ==============================================================================
# ThoughtForm Categorizer Backend Dockerfile
# Debian slim base image required for glibc support (onnxruntime-node / Xenova)
# ==============================================================================

FROM node:20-slim AS builder

WORKDIR /app

# Install build dependencies
COPY package*.json ./
RUN npm ci

# Copy application source and configs
COPY tsconfig.json ./
COPY src/ ./src/
COPY data/ ./data/

# Compile TypeScript to JavaScript
RUN npm run build

# ==============================================================================
# Production Runner
# ==============================================================================
FROM node:20-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=5000

# Install curl / wget for health checks
RUN apt-get update && apt-get install -y --no-install-recommends curl && rm -rf /var/lib/apt/lists/*

# Install production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev

# Copy compiled files and taxonomy data from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/data ./data

# Expose HTTP API Port
EXPOSE 5000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -f http://localhost:5000/api/health || exit 1

CMD ["node", "dist/server.js"]
