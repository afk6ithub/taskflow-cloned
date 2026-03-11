# ---- Build Stage ----
FROM node:24-alpine AS builder
RUN apk add --no-cache python3 make g++ gcc
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
# Copy all source files into builder so runtime stage doesn't need context
COPY src/ ./src/
COPY public/ ./public/

# ---- Runtime Stage ----
FROM node:24-alpine
WORKDIR /app

# Create non-root user
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

# Copy everything from builder stage (no build context access needed)
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/src ./src/
COPY --from=builder /app/public ./public/
COPY --from=builder /app/package.json ./

# Create data directory with proper permissions
RUN mkdir -p /app/data && chown -R appuser:appgroup /app

USER appuser

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "const http = require('http'); http.get('http://localhost:3000/', (r) => { process.exit(r.statusCode === 200 ? 0 : 1); }).on('error', () => process.exit(1));"

CMD ["node", "src/server.js"]
