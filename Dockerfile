# ------ STAGE 1: BUILD THE FRONTEND ------
FROM node:20-slim AS builder

WORKDIR /app

# Install frontend dependencies
COPY client/package*.json ./client/
RUN npm install --prefix client

# Copy frontend source
COPY client/ ./client/

# Build the Vite frontend
RUN npm run build --prefix client


# ------ STAGE 2: RUN THE APP ------
FROM node:20-alpine

WORKDIR /app

# Install backend dependencies only
COPY server/package*.json ./server/
RUN npm install --omit=dev --prefix server

# Copy backend source
COPY server/ ./server/

# Copy compiled frontend assets from the builder stage
COPY --from=builder /app/client/dist ./client/dist

# The app listens on a dynamic host-provided port at runtime
EXPOSE 3000

CMD ["node", "server/index.js"]