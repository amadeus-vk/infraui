# Stage 1: build the React application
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

# Stage 2: run the API and serve the compiled application
FROM node:22-alpine AS runtime

WORKDIR /app
ENV NODE_ENV=production
ENV INFRAUI_SERVER_HOST=0.0.0.0
ENV INFRAUI_SERVER_PORT=3000

COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY --chown=node:node server ./server

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/healthz || exit 1

CMD ["node", "server/index.js"]
