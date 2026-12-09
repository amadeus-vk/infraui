# Stage 1: build the static application
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ARG GIT_COMMIT=local
ARG BUILD_DATE=unknown
ENV VITE_GIT_COMMIT=${GIT_COMMIT}
ENV VITE_BUILD_DATE=${BUILD_DATE}

RUN npm run build

# Stage 2: serve the compiled assets
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://localhost/healthz || exit 1

CMD ["nginx", "-g", "daemon off;"]
