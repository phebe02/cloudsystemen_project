# Stap 1: dependencies installeren. Deze stap komt niet in de uiteindelijke image.
FROM node:24.24.0-alpine3.25@sha256:deb5d6677935319519001805859a80efb24b45a7e9e291f574809f3b938eba6f AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
# npm ci installeert exact wat in de lockfile staat.
RUN npm ci --omit=dev --ignore-scripts

# Stap 2: de runtime. Kale Alpine met enkel het node-programma: geen npm, geen compiler.
FROM alpine:3.25.1@sha256:deacde40308b959536d03736c06b3d40e090189155a25fe244ec5c606cf9dc2e
# busybox en ssl_client: minstens de versie met de fix voor CVE-2026-124747.
# Mag weg zodra de basisimage zelf een nieuwere versie bevat.
RUN apk add --no-cache libstdc++ 'busybox>=1.38.0-r12' 'busybox-binsh>=1.38.0-r12' 'ssl_client>=1.38.0-r12'
COPY --from=dependencies /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY public ./public

# Een gebruiker zonder rechten. De bestanden blijven van root: de app kan zichzelf niet wijzigen.
USER 10001:10001
ENV NODE_ENV=production PORT=3000
EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --start-interval=2s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]

# Onderaan, want deze waarden veranderen bij elke build en maken de cache erna ongeldig.
ARG APP_VERSION=dev
ARG GIT_SHA=onbekend
ENV APP_VERSION=$APP_VERSION GIT_SHA=$GIT_SHA

CMD ["node", "src/server.js"]
