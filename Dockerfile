FROM node:22-alpine AS builder

WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./

# Install dependencies with npm ci
RUN npm ci

# Copy source files needed for build
COPY index.html vite.config.mts tsconfig.json ./
COPY src ./src

# Run Vite build
RUN npm run build

# Verify dist/index.html exists
RUN test -f dist/index.html

# Prune devDependencies for runtime stage
RUN npm prune --omit=dev

FROM node:22-alpine AS runtime

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Copy package.json and production node_modules from builder
COPY package.json ./
COPY --from=builder /app/node_modules ./node_modules

# Copy server source files
COPY server ./server

# Copy the production dist directory from builder
COPY --from=builder /app/dist ./dist

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1

# Start the application
CMD ["node", "server/index.js"]