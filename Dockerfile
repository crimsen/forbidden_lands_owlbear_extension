# Statischer Web-Server für die Owlbear-Extension (Quasar-SPA).
# Mehrstufig: bauen mit Node, ausliefern mit nginx.
FROM node:22-alpine AS build
WORKDIR /app
# Erst alles kopieren: der postinstall (`quasar prepare`) braucht quasar.config.ts.
COPY . .
RUN yarn install --frozen-lockfile --network-timeout 600000
RUN yarn build

FROM nginx:alpine
COPY --from=build /app/dist/spa /usr/share/nginx/html
