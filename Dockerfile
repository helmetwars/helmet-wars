# The whole game: the server also serves the built page, all on one web port.
FROM node:22-slim AS build
WORKDIR /app
COPY . .
RUN npm ci && npm run build -w @helmet-wars/client && npm run build -w @helmet-wars/server

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY client/package.json client/
COPY server/package.json server/
RUN npm ci --omit=dev --workspace=@helmet-wars/server
COPY --from=build /app/server/dist server/dist
COPY --from=build /app/client/dist client/dist
EXPOSE 8787
USER node
CMD ["node", "server/dist/main.js"]
