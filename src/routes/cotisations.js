// Tous les versements de l'association (en réunion et hors réunion) — admin et agent
//   GET /api/cotisations?du=AAAA-MM-JJ&au=AAAA-MM-JJ&type=reunion|hors_reunion&membre=ID
// L'ajout d'un versement hors réunion passe par /api/membres/:id/versements.
const express = require('express');
const { prisma } = require('../db');
const v = require('../validation');
const s = require('../serialize');

const router = express.Router();
// Toutes les requêtes sont limitées à l'association de l'utilisateur : req.asso (middleware association)

const arrondi = (n) => Math.round(n * 100) / 100;

router.get('/', async (req, res, next) => {
  try {
    const du = v.date(req.query.du, 'date de début');
    const au = v.date(req.query.au, 'date de fin');
    const type = ['reunion', 'hors_reunion'].includes(req.query.type) ? req.query.type : null;
    const membreId = v.idOptionnel(req.query.membre);

    const where = {
      membre: { association_id: req.asso },
      ...(membreId ? { membre_id: membreId } : {}),
      ...(type === 'reunion' ? { reunion_id: { not: null } } : {}),
      ...(type === 'hors_reunion' ? { reunion_id: null } : {}),
      // Date du versement : jour entier inclus pour « au »
      ...(du || au
        ? {
            paye_le: {
              ...(du ? { gte: new Date(`${du}T00:00:00Z`) } : {}),
              ...(au ? { lt: new Date(new Date(`${au}T00:00:00Z`).getTime() + 86400000) } : {}),
            },
          }
        : {}),
    };

    const liste = await prisma.cotisation.findMany({
      where,
      orderBy: [{ paye_le: 'desc' }, { id: 'desc' }],
      take: 5000,
      include: {
        membre: { select: { id: true, prenom: true, nom: true } },
        reunion: { select: { id: true, date: true, lieu: true } },
        encaisseur: { select: { nom: true } },
      },
    });

    const versements = liste.map(({ membre, reunion, encaisseur, ...c }) => ({
      ...s.cotisation(c),
      membre_nom: `${membre.prenom} ${membre.nom}`,
      reunion: reunion ? { id: reunion.id, date: s.jour(reunion.date), lieu: reunion.lieu } : null,
      enregistre_par: encaisseur ? encaisseur.nom : null,
    }));
    const total = (filtre) => arrondi(versements.filter(filtre).reduce((t, x) => t + x.montant, 0));

    res.json({
      versements,
      totaux: {
        nombre: versements.length,
        total: total(() => true),
        en_reunion: total((x) => x.reunion !== null),
        hors_reunion: total((x) => x.reunion === null),
      },
    });
  } catch (e) { next(e); }
});

module.exports = router;
