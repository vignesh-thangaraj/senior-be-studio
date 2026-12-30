# Lean multi-stage Dockerfile for QA Harness Review Queue API & Worker (S28)
FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json ./
COPY packages/contracts/package.json packages/contracts/
COPY packages/domain/package.json packages/domain/
COPY apps/review-queue/package.json apps/review-queue/
RUN npm install --workspaces --include-workspace-root
COPY packages packages
COPY apps/review-queue apps/review-queue
RUN npm --workspace @senior-be/review-queue run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/packages ./packages
COPY --from=builder --chown=node:node /app/apps/review-queue/package.json ./apps/review-queue/
COPY --from=builder --chown=node:node /app/apps/review-queue/dist ./apps/review-queue/dist
USER node
EXPOSE 3000
CMD ["node", "apps/review-queue/dist/main.js"]
