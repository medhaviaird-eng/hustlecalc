# Dockerfile for local development with hot reload
FROM node:20-alpine

# Install dependencies for native modules (sharp for image optimization)
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Install dependencies first (cached layer)
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . .

# Expose the development server port
EXPOSE 3000

# Start Next.js dev server with hot reload
CMD ["npm", "run", "dev"]