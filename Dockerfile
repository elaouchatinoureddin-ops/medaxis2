FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node package.json ./
COPY --chown=node:node scripts ./scripts
COPY --chown=node:node server ./server
COPY --chown=node:node public ./public
USER node
ENV NODE_ENV=production BIND_HOST=0.0.0.0 PORT=8788
EXPOSE 8788
CMD ["node", "server/start.mjs"]
