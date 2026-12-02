# Déployer FOTTAL sur un VPS

Ce guide met FOTTAL en ligne sur un serveur à vous (VPS), en **HTTPS**, avec Docker.

```
Internet ──HTTPS──▶ Caddy (certificat automatique, ports 80/443)
                       │
                       ▼
                    app : Node.js (API + interface)  ──▶  db : PostgreSQL (données sur le serveur)
```

Tout est décrit dans `docker-compose.prod.yml` : une seule commande démarre ou met à jour l'ensemble.

---

## 1. Ce qu'il faut avant de commencer

| Élément | Recommandation |
|---|---|
| **VPS** | Ubuntu 24.04, **2 Go de RAM minimum** (la construction de l'interface en a besoin), 20 Go de disque. Hostinger, OVH, Contabo, Hetzner… |
| **Nom de domaine** | ex. `fottal.com` ou un sous-domaine `app.mondomaine.com` |
| **Accès SSH** | l'adresse IP du VPS et le mot de passe `root` (ou une clé SSH), envoyés par l'hébergeur |

## 2. Faire pointer le domaine vers le VPS

Chez votre registraire (là où le domaine est acheté), dans la zone DNS, ajoutez :

| Type | Nom | Valeur |
|---|---|---|
| `A` | `@` (ou `app` pour un sous-domaine) | l'adresse IP du VPS |

La propagation prend de quelques minutes à quelques heures. Vérification depuis votre PC :

```powershell
nslookup fottal.com
```

## 3. Se connecter au VPS et installer Docker

Depuis le terminal de votre PC :

```powershell
ssh root@ADRESSE_IP_DU_VPS
```

Puis, **sur le VPS** :

```bash
# Mises à jour
apt update && apt upgrade -y

# Docker (script officiel)
curl -fsSL https://get.docker.com | sh

# Pare-feu : SSH + web uniquement
ufw allow OpenSSH
ufw allow 80
ufw allow 443
ufw --force enable
```

> **Seulement 1 Go de RAM ?** Ajoutez 2 Go d'espace d'échange (swap), sinon la construction peut échouer :
> `fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile && echo '/swapfile none swap sw 0 0' >> /etc/fstab`

## 4. Récupérer le projet et le configurer

```bash
cd /opt
git clone https://github.com/diallo99bouss/fottal.git
cd fottal

cp .env.production.example .env
nano .env
```

Remplissez le fichier `.env` :

| Variable | Valeur |
|---|---|
| `DOMAINE` | votre domaine, sans `https://` (ex. `fottal.com`) |
| `EMAIL_SSL` | votre email (pour les certificats HTTPS) |
| `POSTGRES_PASSWORD` | résultat de `openssl rand -hex 24` |
| `JWT_SECRET` | résultat de `openssl rand -hex 32` |

Dans `nano` : **Ctrl+O** puis **Entrée** pour enregistrer, **Ctrl+X** pour quitter.

> Le dépôt doit être accessible depuis le VPS. S'il est **privé**, utilisez un jeton GitHub :
> `git clone https://VOTRE_JETON@github.com/diallo99bouss/fottal.git`

## 5. Démarrer

```bash
docker compose -f docker-compose.prod.yml up -d --build
```

La première fois, comptez quelques minutes (téléchargements et construction). Ensuite :

```bash
# État des services (les trois doivent être « running » / « healthy »)
docker compose -f docker-compose.prod.yml ps

# Journal de l'application (Ctrl+C pour quitter)
docker compose -f docker-compose.prod.yml logs -f app
```

Ouvrez **https://votre-domaine** : la page commerciale s'affiche, avec le cadenas HTTPS.

## 6. Créer votre compte super-admin

```bash
docker compose -f docker-compose.prod.yml exec app npm run user:create -- vous@exemple.com MotDePasseSolide superadmin "Votre Nom"
```

Connectez-vous sur **https://votre-domaine/connexion**, puis créez les associations depuis l'espace **Associations**
(ou depuis **Demandes d'accès** quand quelqu'un remplit le formulaire de la page commerciale).

---

## Mettre à jour après un `git push` sur `main`

Sur le VPS :

```bash
cd /opt/fottal
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

Les migrations de la base s'appliquent automatiquement au redémarrage de l'application.
**Faites une sauvegarde avant chaque mise à jour** (voir ci-dessous).

## Sauvegardes

Sauvegarde manuelle (fichier dans `sauvegardes/`, les 30 dernières sont gardées) :

```bash
cd /opt/fottal
sh scripts/sauvegarde.sh
```

Sauvegarde automatique chaque nuit à 3 h :

```bash
crontab -e
# ajouter la ligne :
0 3 * * * cd /opt/fottal && sh scripts/sauvegarde.sh >> sauvegardes/journal.log 2>&1
```

Récupérer une sauvegarde sur votre PC (depuis le terminal de votre PC) :

```powershell
scp root@ADRESSE_IP_DU_VPS:/opt/fottal/sauvegardes/fottal-AAAA-MM-JJ_HHMM.sql.gz .
```

Restaurer une sauvegarde (**remplace toutes les données actuelles**) :

```bash
cd /opt/fottal
docker compose -f docker-compose.prod.yml stop app
gunzip -c sauvegardes/fottal-AAAA-MM-JJ_HHMM.sql.gz | docker compose -f docker-compose.prod.yml exec -T db psql -U fottal -d fottal
docker compose -f docker-compose.prod.yml start app
```

## Reprendre les données de votre PC (facultatif, au premier déploiement)

Pour retrouver en ligne l'association Fottal et ses données saisies en local :

1. **Sur votre PC**, exportez la base locale :
   ```powershell
   docker compose exec -T db pg_dump -U association -d association --no-owner --no-privileges > fottal-local.sql
   scp fottal-local.sql root@ADRESSE_IP_DU_VPS:/opt/fottal/
   ```
2. **Sur le VPS**, avant le tout premier démarrage de l'application (étape 5), démarrez seulement la base puis importez :
   ```bash
   cd /opt/fottal
   docker compose -f docker-compose.prod.yml up -d db
   docker compose -f docker-compose.prod.yml exec -T db psql -U fottal -d fottal < fottal-local.sql
   docker compose -f docker-compose.prod.yml up -d --build
   rm fottal-local.sql
   ```

Les comptes et mots de passe de votre PC fonctionnent alors aussi en ligne.

---

## En cas de problème

| Symptôme | Piste |
|---|---|
| Le site ne répond pas | `docker compose -f docker-compose.prod.yml ps` puis `logs app` / `logs caddy` |
| Pas de HTTPS / erreur de certificat | le domaine pointe-t-il bien vers le VPS (`nslookup`) ? les ports 80 et 443 sont-ils ouverts (`ufw status`) ? voir `logs caddy` |
| `POSTGRES_PASSWORD manquant` | le fichier `.env` n'est pas rempli ou pas dans `/opt/fottal` |
| La construction s'arrête (« Killed ») | mémoire insuffisante : ajoutez du swap (étape 3) |
| Plus de place disque | `docker system prune -af` (supprime les anciennes images, **pas** les données) |
