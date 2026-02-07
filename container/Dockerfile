# NanoClaw Agent Container
# Runs Claude Agent SDK in isolated Linux VM with browser automation
FROM golang:alpine AS builder
ARG TARGETOS
ARG TARGETARCH
ARG TARGETVARIANT
WORKDIR /app

RUN apk add --no-cache git
RUN git clone --depth 1 --branch main \
    https://github.com/SSYCloud/claude-code-proxy-ssy.git .

# 1. CGO_ENABLED=0: 确保静态链接，不依赖系统 C 库
# 2. -ldflags="-s -w": 减小二进制体积 (去除调试符号)
# 3. 目标文件: /app/claudeproxy
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH GOARM=$TARGETVARIANT go build \
    -ldflags="-s -w" \
    -o claudeproxy \
    main.go

FROM node:22-slim
RUN apt-get update && apt-get install -y \
    chromium \
    fonts-liberation \
    fonts-noto-color-emoji \
    libgbm1 \
    libnss3 \
    libatk-bridge2.0-0 \
    libgtk-3-0 \
    libx11-xcb1 \
    libxcomposite1 \
    libxdamage1 \
    libxrandr2 \
    libasound2 \
    libpangocairo-1.0-0 \
    libcups2 \
    libdrm2 \
    libxshmfence1 \
    curl \
    git \
    && rm -rf /var/lib/apt/lists/*

# Set Chromium path for agent-browser
ENV AGENT_BROWSER_EXECUTABLE_PATH=/usr/bin/chromium
ENV PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium

# Install agent-browser and claude-code globally
RUN npm install -g agent-browser @anthropic-ai/claude-code
# Create app directory
WORKDIR /app

# Copy package files first for better caching
COPY agent-runner/package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY agent-runner/ ./
RUN npm run build
COPY --from=builder /app/claudeproxy /usr/local/bin/
COPY claudeproxy-config.json /home/node/.claudeproxy/config.json
RUN chown -R node:node /home/node

# Create entrypoint script
# Sources env from mounted /workspace/env-dir/env if it exists (workaround for Apple Container -i bug)
RUN printf '#!/bin/bash\n\
set -e\n\
[ -f /workspace/env-dir/env ] && export $(cat /workspace/env-dir/env | xargs)\n\
cat > /tmp/input.json\n\
claudeproxy start \n\
sleep 2\n\
export ANTHROPIC_BASE_URL=http://0.0.0.0:3180\n\
export ANTHROPIC_AUTH_TOKEN=claudeproxy\n\
node /app/dist/index.js < /tmp/input.json\n' > /app/entrypoint.sh && chmod +x /app/entrypoint.sh

# Switch to non-root user (required for --dangerously-skip-permissions)
USER node
WORKDIR /workspace/group
# Entry point reads JSON from stdin, outputs JSON to stdout
ENTRYPOINT ["/app/entrypoint.sh"]
