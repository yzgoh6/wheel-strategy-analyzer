# Stage 1: Python dependencies
FROM python:3.12-slim AS python-deps
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Stage 2: Next.js build
FROM node:20-slim AS node-build
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --ignore-scripts
COPY frontend/ .
RUN npm run build

# Stage 3: Runtime
FROM python:3.12-slim

# Install Node.js runtime
RUN apt-get update && apt-get install -y --no-install-recommends curl && \
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash - && \
    apt-get install -y --no-install-recommends nodejs && \
    apt-get purge -y curl && apt-get autoremove -y && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy Python packages
COPY --from=python-deps /usr/local/lib/python3.12/site-packages /usr/local/lib/python3.12/site-packages
COPY backend/ /app/backend/

# Copy Next.js standalone output
COPY --from=node-build /app/.next/standalone /app/frontend/
COPY --from=node-build /app/.next/static /app/frontend/.next/static
COPY --from=node-build /app/public /app/frontend/public

EXPOSE 3000

ENV HOSTNAME="0.0.0.0"
ENV PORT=3000

CMD ["node", "/app/frontend/server.js"]
