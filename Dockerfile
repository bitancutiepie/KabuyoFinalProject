# KaBuyo — single-origin image.
#
# Express serves both /api and frontend/, so the site and the API share one
# origin and the httpOnly session cookie stays first-party. Do not split this
# into separate frontend/backend services.
FROM node:20-alpine

ENV NODE_ENV=production
WORKDIR /app

# Dependencies first so a source-only change reuses the cached layer.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Runtime files only: no database/, scripts/, docs/ or tests/ inside the image.
COPY --chown=node:node backend ./backend
COPY --chown=node:node frontend ./frontend

# Uploaded seller photos land here. This directory is EPHEMERAL on free hosting
# tiers — see docs/DEPLOY.md for the storage-adapter remedy.
RUN mkdir -p backend/src/uploads src/uploads && chown -R node:node backend/src/uploads src/uploads

USER node

# Render injects PORT; 4000 matches .env.example for manual `docker run`.
ENV PORT=4000
EXPOSE 4000

CMD ["node", "backend/src/server.js"]
