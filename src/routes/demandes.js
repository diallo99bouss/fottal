// Demandes d'accès envoyées depuis la page commerciale — route PUBLIQUE (sans connexion)
//   POST /api/demandes
// Anti-abus : champ piège invisible (« site_web », rempli seulement par les robots),
// 5 demandes par heure et par adresse IP, longueurs limitées.
const express = require('express');
const { prisma } = require('../db');
const v = require('../validation');

const router = express.Router();

const LIMITE = 5;
const FENETRE_MS = 60 * 60 * 1000;
const envois = new Map(); // ip -> horodatages des derniers envois (mémoire du serveur)

function tropDEnvois(ip) {
  const maintenant = Date.now();
  const recents = (envois.get(ip) || []).filter((t) => maintenant - t < FENETRE_MS);
  recents.push(maintenant);
  envois.set(ip, recents);
  // Nettoyage léger pour que la table ne grossisse pas indéfiniment
  if (envois.size > 5000) for (const [k, t] of envois) if (!t.some((x) => maintenant - x < FENETRE_MS)) envois.delete(k);
  return recents.length > LIMITE;
}

function texte(valeur, champ, max, opts) {
  const t = v.texte(valeur, champ, opts);
  if (t && t.length > max) throw new v.ErreurValidation(`Le champ « ${champ} » est trop long (${max} caractères maximum)`);
  return t;
}

router.post('/', async (req, res, next) => {
  try {
    const body = req.body || {};
    // Robot : on fait comme si tout allait bien, sans rien enregistrer
    if (body.site_web) return res.status(201).json({ ok: true });
    if (tropDEnvois(req.ip)) {
      return res.status(429).json({ erreur: 'Trop de demandes envoyées. Réessayez dans une heure.' });
    }
    const nb = body.nombre_membres;
    const nombre_membres = nb === undefined || nb === null || nb === '' ? null : Number(nb);
    if (nombre_membres !== null && (!Number.isInteger(nombre_membres) || nombre_membres < 0 || nombre_membres > 100000)) {
      throw new v.ErreurValidation('Nombre de membres invalide');
    }
    const email = texte(body.email, 'email', 200);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new v.ErreurValidation('Adresse email invalide');
    await prisma.demandeAcces.create({
      data: {
        association_nom: texte(body.association_nom, "nom de l'association", 150, { requis: true }),
        nom: texte(body.nom, 'votre nom', 150, { requis: true }),
        telephone: texte(body.telephone, 'téléphone', 40, { requis: true }),
        email: email ? email.toLowerCase() : null,
        ville: texte(body.ville, 'ville', 100),
        nombre_membres,
        message: texte(body.message, 'message', 2000),
      },
    });
    res.status(201).json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
