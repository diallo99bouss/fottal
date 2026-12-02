# Image de production FOTTAL : API Express + interface Next.js (construite en site statique)
# Construite par docker-compose.prod.yml — voir docs/DEPLOIEMENT-VPS.md

# ---------- 1. Construction ----------
FROM node:24-slim AS build
# openssl : requis par le moteur de migrations de Prisma
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# Dépendances de l'API (le postinstall génère le client Prisma : le schéma doit être présent)
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci

# Dépendances de l'interface, puis construction du site statique (web/out)
COPY web/package.json web/package-lock.json ./web/
RUN npm ci --prefix web
COPY web ./web
RUN npm run web:build

# ---------- 2. Exécution ----------
FROM node:24-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
# Dépendances de production uniquement (prisma en fait partie : migrations au démarrage)
RUN npm ci --omit=dev && npm cache clean --force

COPY src ./src
COPY scripts ./scripts
COPY --from=build /app/web/out ./web/out

USER node
EXPOSE 3000
# Applique les migrations en attente, puis démarre le serveur
CMD ["sh", "-c", "npx prisma migrate deploy && node src/server.js"]
