# Stage 1: Build stage
# Pinned at or above 22.23.4, the fix for CVE-2026-111497 (Brotli
# decompression RCE), so a cached older node:22 layer can't be reused.
FROM node:22.23.4 AS builder
WORKDIR /app

# Install dependencies first (leverage Docker caching)
COPY package.json package-lock.json ./
RUN npm ci

# Copy source code and build the application
COPY . .

# Copy Prisma schema, switch to postgresql provider and generate Prisma client
RUN sed -i 's/provider = "sqlite"/provider = "postgresql"/g' prisma/schema.prisma
RUN npx prisma generate

ENV NEXT_TELEMETRY_DISABLED=1
ENV DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy"
ENV IS_BUILD=true
# Nothing instance-specific is baked into the build: PostHog, APP_URL,
# INSTANCE_MODE etc. are all read at runtime, so one published image serves
# vitana.rsvp and every <couple>.vitana.rsvp (see src/lib/instance-mode.ts).
# Limit Node.js heap to 1024MB to force aggressive garbage collection during Next build
ENV NODE_OPTIONS="--max-old-space-size=1024"
SHELL ["/bin/bash", "-o", "pipefail", "-c"]
RUN npm run build

# Stage 2: Production runner stage
FROM node:22.23.4-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Install openssl (required for Prisma), ca-certificates (required for secure S3 outbound requests), curl (for health checks), and global prisma CLI (for startup db push)
RUN apt-get update && apt-get install -y openssl ca-certificates curl && rm -rf /var/lib/apt/lists/*
RUN npm install -g prisma@7.8.0 && npm cache clean --force

# Copy built standalone files, public assets, static assets, and prisma folder
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma

# Generate a zero-dependency pure CommonJS Prisma config for runtime execution
RUN echo 'module.exports = { schema: "prisma/schema.prisma", datasource: { url: process.env.DATABASE_URL } };' > prisma.config.js

# Expose port
EXPOSE 3000

# Copy start script
COPY start.sh ./
RUN chmod +x start.sh

# The commit this image was built from, reported by /api/health so a redeploy
# can be checked (the publish workflow passes it). Last, so it doesn't bust
# the cache of the layers above. Same for every couple: not per-instance.
ARG APP_VERSION=unknown
ENV APP_VERSION=$APP_VERSION

# Configure database-free health check for Docker / Coolify
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

CMD ["./start.sh"]
