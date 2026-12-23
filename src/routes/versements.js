// Versements hors réunion d'un membre (virement, espèces remises entre deux réunions…) — admin et agent
// Monté sous /api/membres/:id/versements (voir routes/membres.js)
//   POST   /           { montant, mode, date, commentaire }
//   PUT    /:vid
//   DELETE /:vid
// Ils comptent dans le solde du membre (réglant d'abord ses retards les plus anciens),
// mais n'entrent dans le bilan d'aucune réunion.
const express = require('express');
const { prisma } = require('../db');
const v = require('../validation');
const s = require('../serialize');
const { role } = require('../middleware/auth');

const router = express.Router({ mergeParams: true });
router.use(role('admin', 'agent'));

const MODES = ['especes', 'virement', 'autre'];

// Le membre doit appartenir à l'association de l'utilisateur
router.use(async (req, res, next) => {
  try {
    const m = await prisma.membre.findFirst({
      where: { id: v.id(req.params.id), association_id: req.asso },
      select: { id: true },
    });
    if (!m) return res.status(404).json({ erreur: 'Membre introuvable' });
    req.membreId = m.id;
    next();
  } catch (e) { next(e); }
});

function lire(body, existant) {
  const montant = v.montant(body.montant, 'montant', existant ? s.nombre(existant.montant) : null);
  if (!(montant > 0)) throw new v.ErreurValidation('Le montant versé doit être supérieur à 0');
  const date = v.date(body.date, 'date');
  if (date && date > s.aujourdhui()) throw new v.ErreurValidation('La date du versement ne peut pas être dans le futur');
  const commentaire = v.texte(body.commentaire, 'commentaire');
  if (commentaire && commentaire.length > 300) throw new v.ErreurValidation('Commentaire trop long (300 caractères maximum)');
  return {
    montant,
    mode: MODES.includes(body.mode) ? body.mode : existant ? existant.mode : 'virement',
    // Midi UTC : la date reste la même quel que soit le fuseau horaire
    paye_le: date ? new Date(`${date}T12:00:00Z`) : existant ? existant.paye_le : new Date(),
    commentaire,
  };
}

async function versementOu404(req, res) {
  const c = await prisma.cotisation.findFirst({
    where: { id: v.id(req.params.vid), membre_id: req.membreId, reunion_id: null },
  });
  if (!c) res.status(404).json({ erreur: 'Versement introuvable' });
  return c;
}

router.post('/', async (req, res, next) => {
  try {
    const data = lire(req.body || {});
    const c = await prisma.cotisation.create({
      data: { ...data, membre_id: req.membreId, reunion_id: null, encaisse_par: req.utilisateur.id },
    });
    res.status(201).json(s.cotisation(c));
  } catch (e) { next(e); }
});

router.put('/:vid', async (req, res, next) => {
  try {
    const existant = await versementOu404(req, res);
    if (!existant) return;
    const c = await prisma.cotisation.update({ where: { id: existant.id }, data: lire(req.body || {}, existant) });
    res.json(s.cotisation(c));
  } catch (e) { next(e); }
});

router.delete('/:vid', async (req, res, next) => {
  try {
    const existant = await versementOu404(req, res);
    if (!existant) return;
    await prisma.cotisation.delete({ where: { id: existant.id } });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
