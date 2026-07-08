# Build stage
FROM node:20-slim AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including devDependencies to build)
RUN npm ci || npm install

# Copy source code
COPY . .

# Build both React app and Express backend
RUN npm run build

# Production stage
FROM node:20-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Copy package.json to run production scripts
COPY package*.json ./

# Install only production dependencies to minimize image size
RUN npm ci --only=production || npm install --only=production

# Copy built assets from builder
COPY --from=builder /app/dist ./dist

# Create folder for storing case database & generated documents
RUN mkdir -p /app/data

# Expose server port (internally binds to 3000)
EXPOSE 3000

# Start server
CMD ["npm", "run", "start"]
