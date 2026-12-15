# Node 24 runs the TypeScript sources directly and ships node:sqlite: no build step.
FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src ./src
ENV NODE_ENV=production PORT=3000 DB_PATH=/data/data.db UPLOADS_DIR=/data/uploads
RUN mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 3000
CMD ["node", "src/server.ts"]
