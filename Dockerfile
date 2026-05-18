# Stage 1: Build stage
FROM node:20-alpine AS builder
WORKDIR /app

# Install build dependencies for better-sqlite3 compilation if needed
RUN apk add --no-cache libc6-compat python3 make g++

# Install dependencies first (leverage Docker caching)
COPY package.json package-lock.json ./
RUN npm ci

# Copy Prisma schema and generate Prisma client
COPY prisma ./prisma
RUN sed -i 's/provider = "sqlite"/provider = "postgresql"/g' prisma/schema.prisma
RUN npx prisma generate

# Copy source code and build the application
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Stage 2: Production runner stage
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Copy package files and install production dependencies
COPY package.json package-lock.json ./
RUN apk add --no-cache libc6-compat
RUN npm ci --only=production

# Copy built files, public folder, and prisma files
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/node_modules/@prisma/client ./node_modules/@prisma/client

# Create persistent storage folder for SQLite
RUN mkdir -p /data

# Expose port
EXPOSE 3000

# Copy start script
COPY start.sh ./
RUN chmod +x start.sh

CMD ["./start.sh"]
