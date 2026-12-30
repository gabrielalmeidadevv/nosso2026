FROM node:22-bookworm-slim AS base

FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build
RUN npx remotion bundle remotion/index.ts --out-dir=.remotion-bundle

FROM base AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV REMOTION_BROWSER_EXECUTABLE="/usr/bin/chromium"

RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    chromium \
    ca-certificates \
    fonts-liberation \
    libnss3 \
    libatk-bridge2.0-0 \
    libgbm1 \
    libasound2 \
    wget \
    && rm -rf /var/lib/apt/lists/*

RUN groupadd --system --gid 1001 nodejs && useradd --system --uid 1001 --gid nodejs -m -d /home/nextjs nextjs
ENV HOME="/home/nextjs"
ENV XDG_CONFIG_HOME="/tmp/chromium-config"
ENV XDG_CACHE_HOME="/tmp/chromium-cache"
RUN mkdir -p /app/data/pages /tmp/remotion /tmp/chromium-config /tmp/chromium-cache /home/nextjs/.config /home/nextjs/.cache \
    && chown -R nextjs:nodejs /app/data /tmp/remotion /tmp/chromium-config /tmp/chromium-cache /home/nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/.remotion-bundle ./.remotion-bundle
COPY --from=deps /app/node_modules/@remotion ./node_modules/@remotion
COPY --from=deps /app/node_modules/remotion ./node_modules/remotion

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
