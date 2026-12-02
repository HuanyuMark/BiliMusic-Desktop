FROM node:22-alpine
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN npm install --global pnpm@12.25.1 \
 && pnpm install --frozen-lockfile --prod
COPY *.mjs ./
USER node
ENV HOST=127.0.0.1 PORT=3181 NODE_ENV=production
CMD ["node","server.mjs"]
