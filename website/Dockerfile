FROM node:22-alpine
WORKDIR /site
COPY package.json pnpm-lock.yaml ./
RUN npm install --global pnpm@12.25.1 \
 && pnpm install --frozen-lockfile --prod --ignore-scripts
COPY server.mjs policy.mjs validation.mjs feedback-admin.mjs feedback-submission.mjs feedback-tracking.mjs releases.mjs releases.json downloads.mjs plugin-stats.mjs apk-downloads.mjs updater.mjs updater.json ./
COPY public ./public
COPY scripts ./scripts
ENV HOST=0.0.0.0 PORT=3180
USER node
EXPOSE 3180
CMD ["node", "server.mjs"]
