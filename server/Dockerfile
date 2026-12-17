# API server image. Build from the REPO ROOT, because the server imports packages/shared:
#   docker build -f server/Dockerfile -t road-to-toeic-api .
# Secrets (FIREBASE_*, GEMINI_API_KEY) are set on the service, never baked in.
FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY server/package.json server/package-lock.json server/
RUN cd server && npm ci --omit=dev
COPY packages/shared packages/shared
COPY server/src server/src
USER node
EXPOSE 8080
CMD ["node", "server/src/server.js"]
