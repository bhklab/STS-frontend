# Stage 1: Build the React application
FROM node:22.18.0-slim AS builder

WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy the rest of the application code
COPY . .

# Build the Vite app (outputs to /app/dist by default)
RUN npm run build

# Stage 2: Serve the application with nginx
FROM nginx:1.27-alpine

# Replace nginx's default site with ours: serves the app and forwards /api to the backend
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy the built assets from the builder stage into the folder nginx serves
COPY --from=builder /app/dist /usr/share/nginx/html

# Cloud Run sends traffic to port 8080 (matches "listen" in nginx.conf)
EXPOSE 8080

# The nginx image already starts nginx by default, so no CMD is needed
