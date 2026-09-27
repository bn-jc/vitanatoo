# Stage 1: Build stage
FROM node:22 AS builder
WORKDIR /app

# Install dependencies first (leverage Docker caching)
# The npm cache mount keeps downloaded tarballs between builds, so a
# package-lock change only fetches what actually changed.
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

# Copy source code and build the application
COPY . .

# Copy Prisma schema, switch to postgresql provider and generate Prisma client
RUN sed -i 's/provider = "sqlite"/provider = "postgresql"/g' prisma/schema.prisma
RUN npx prisma generate

# Accept Coolify-injected build args (must be declared to avoid Docker ARG errors)
ARG DATABASE_URL
ARG JWT_SECRET
ARG S3_ACCESS_KEY_ID
ARG S3_SECRET_ACCESS_KEY
ARG S3_ENDPOINT
ARG S3_BUCKET_NAME
ARG S3_REGION
ARG S3_PUBLIC_URL
ARG S3_FORCE_PATH_STYLE

ENV NEXT_TELEMETRY_DISABLED=1
ENV DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy"
ENV IS_BUILD=true
# Nothing instance-specific is baked into the build: PostHog, APP_URL,
# INSTANCE_MODE etc. are all read at runtime, so one published image serves
# vitana.rsvp and every <couple>.vitana.rsvp (see src/lib/instance-mode.ts).
SHELL ["/bin/bash", "-o", "pipefail", "-c"]
# Turbopack (build:turbo), not webpack: about 2.5x faster on the same machine.
# `npm run build` stays on webpack only for local Windows builds, where
# Turbopack has no native bindings. The .next/cache mount carries Next's
# build cache over to the next image build.
RUN --mount=type=cache,target=/app/.next/cache \
    npm run build:turbo

# Stage 2: Production runner stage
FROM node:22-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Install openssl (required for Prisma), ca-certificates (required for secure S3 outbound requests), curl (for health checks), and global prisma CLI (for startup db push)
RUN apt-get update && apt-get install -y openssl ca-certificates curl && rm -rf /var/lib/apt/lists/*
RUN --mount=type=cache,target=/root/.npm \
    npm install -g --no-audit --no-fund prisma@7.8.0

# Copy built standalone files, public assets, static assets, and prisma folder
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma

# Generate a zero-dependency pure CommonJS Prisma config for runtime execution
RUN echo 'module.exports = { schema: "prisma/schema.prisma", migrations: { path: "prisma/migrations" }, datasource: { url: process.env.DATABASE_URL } };' > prisma.config.js

# Expose port
EXPOSE 3000

# Copy start script
COPY start.sh ./
RUN chmod +x start.sh

# Configure database-free health check for Docker / Coolify
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1

CMD ["./start.sh"]
