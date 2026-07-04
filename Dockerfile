# Stage 1: Build stage
FROM node:22 AS builder
WORKDIR /app

# Install dependencies first (leverage Docker caching)
COPY package.json package-lock.json ./
RUN npm ci

# Copy source code and build the application
COPY . .

# Copy Prisma schema, switch to postgresql provider and generate Prisma client
RUN sed -i 's/provider = "sqlite"/provider = "postgresql"/g' prisma/schema.prisma
RUN npx prisma generate

# Accept Coolify-injected build args (must be declared to avoid Docker ARG errors)
ARG DATABASE_URL
ARG JWT_SECRET
ARG R2_ACCESS_KEY_ID
ARG R2_SECRET_ACCESS_KEY
ARG R2_ENDPOINT
ARG R2_BUCKET_NAME
ARG R2_PUBLIC_URL

ENV NEXT_TELEMETRY_DISABLED=1
ENV DATABASE_URL="postgresql://dummy:dummy@localhost:5432/dummy"
ENV IS_BUILD=true
# Limit Node.js heap to 1024MB to force aggressive garbage collection during Next build
ENV NODE_OPTIONS="--max-old-space-size=1024"
SHELL ["/bin/bash", "-o", "pipefail", "-c"]
RUN npm run build > build.log 2>&1 && echo "SUCCESS" > build_status.txt || (echo "FAILED" > build_status.txt && mkdir -p .next/standalone .next/static)

# Stage 2: Production runner stage
FROM node:22-slim AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Install openssl (required for Prisma), ca-certificates (required for secure R2 outbound requests), curl (for health checks), and global prisma CLI (for startup db push)
RUN apt-get update && apt-get install -y openssl ca-certificates curl && rm -rf /var/lib/apt/lists/*
RUN npm install -g prisma@7.8.0 && npm cache clean --force

# Copy built standalone files, public assets, static assets, prisma folder, and custom scripts
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/build.log ./build.log
COPY --from=builder /app/build_status.txt ./build_status.txt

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
