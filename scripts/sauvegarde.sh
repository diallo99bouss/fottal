#!/bin/sh
# Sauvegarde de la base de production (à lancer sur le VPS, depuis le dossier du projet).
#   sh scripts/sauvegarde.sh
# Crée sauvegardes/fottal-AAAA-MM-JJ_HHMM.sql.gz et garde les 30 plus récentes.
set -eu
cd "$(dirname "$0")/.."
mkdir -p sauvegardes
FICHIER="sauvegardes/fottal-$(date +%Y-%m-%d_%H%M).sql.gz"
docker compose -f docker-compose.prod.yml exec -T db pg_dump -U fottal -d fottal | gzip > "$FICHIER"
echo "Sauvegarde créée : $FICHIER"
# Rotation : on ne garde que les 30 dernières sauvegardes
ls -1t sauvegardes/fottal-*.sql.gz | tail -n +31 | xargs -r rm --
