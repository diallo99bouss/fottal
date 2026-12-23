// Rapports de l'association (admin et agent) — données pour les exports PDF / Excel
//   GET /api/rapports/annuel?annee=2026   rapport financier d'une année
const express = require('express');
const { prisma, Prisma } = require('../db');
const v = require('../validation');
const s = require('../serialize');
const { selectReunions } = require('./reunions');

const router = express.Router();
// Toutes les requêtes sont limitées à l'association de l'utilisateur : req.asso (middleware association)

const arrondi = (n) => Math.round(n * 100) / 100;
const somme = (liste, cle) => arrondi(liste.reduce((t, x) => t + (x[cle] || 0), 0));

router.get('/annuel', async (req, res, next) => {
  try {
    const asso = req.asso;
    // Années qui ont au moins une réunion (la plus récente d'abord)
    const annees = (
      await prisma.$queryRaw`
        SELECT DISTINCT EXTRACT(YEAR FROM date)::int AS annee FROM reunions
         WHERE association_id = ${asso} ORDER BY annee DESC`
    ).map((x) => x.annee);
    const annee = req.query.annee ? v.id(req.query.annee) : annees[0] || new Date().getFullYear();
    const debut = `${annee}-01-01`;
    const fin = `${annee + 1}-01-01`;

    // Réunions de l'année (statistiques : attendus, réglés, encaissé, aides, restant, confié)
    const reunions = (
      await selectReunions(asso, [Prisma.sql`r.date >= ${debut}::date AND r.date < ${fin}::date`])
    ).reverse(); // ordre chronologique

    // Aides de l'année, par type
    const aidesParType = await prisma.$queryRaw`
      SELECT a.type, count(*)::int AS nombre, COALESCE(sum(a.montant), 0)::float AS montant
        FROM aides a JOIN reunions r ON r.id = a.reunion_id
       WHERE r.association_id = ${asso} AND r.date >= ${debut}::date AND r.date < ${fin}::date
       GROUP BY a.type ORDER BY montant DESC`;

    // Détail des aides et des remises de l'année
    const deLAnnee = { reunion: { association_id: asso, date: { gte: s.versDate(debut), lt: s.versDate(fin) } } };
    const [aides, remises, membresActifs, nouveaux, horsReunion] = await Promise.all([
      prisma.aide.findMany({ where: deLAnnee, include: { reunion: { select: { date: true } } }, orderBy: { cree_le: 'asc' } }),
      prisma.remise.findMany({ where: deLAnnee, include: { reunion: { select: { date: true } } }, orderBy: { remis_le: 'asc' } }),
      prisma.membre.count({ where: { association_id: asso, actif: true } }),
      prisma.membre.count({
        where: { association_id: asso, date_adhesion: { gte: s.versDate(debut), lt: s.versDate(fin) } },
      }),
      // Versements faits en dehors des réunions pendant l'année (comptés dans les soldes, pas dans les bilans)
      prisma.cotisation.findMany({
        where: {
          reunion_id: null,
          membre: { association_id: asso },
          paye_le: { gte: new Date(`${debut}T00:00:00Z`), lt: new Date(`${fin}T00:00:00Z`) },
        },
        orderBy: { paye_le: 'asc' },
        include: { membre: { select: { prenom: true, nom: true } } },
      }),
    ]);

    // Ce que les membres actifs doivent aujourd'hui (tous retards confondus)
    const [du] = await prisma.$queryRaw`
      SELECT COALESCE(sum(GREATEST(
               (SELECT COALESCE(sum(r.montant),0) FROM reunions r
                 WHERE r.association_id = m.association_id AND r.date >= m.date_adhesion AND r.date <= CURRENT_DATE)
             - (SELECT COALESCE(sum(c.montant),0) FROM cotisations c WHERE c.membre_id = m.id), 0)),0)::float AS total
        FROM membres m
       WHERE m.actif AND m.association_id = ${asso}`;

    res.json({
      annee,
      annees,
      totaux: {
        reunions: reunions.length,
        encaisse: somme(reunions, 'encaisse'),
        aides: somme(reunions, 'total_aides'),
        restant: somme(reunions, 'restant'),
        confie: somme(reunions, 'total_remis'),
        hors_reunion: arrondi(horsReunion.reduce((t, c) => t + s.nombre(c.montant), 0)),
        reste_du_reunions: somme(reunions, 'reste'), // cotisations de l'année encore dues
        membres_actifs: membresActifs,
        nouveaux_membres: nouveaux,
        restant_du_aujourdhui: du.total, // toutes années confondues
      },
      reunions,
      aides_par_type: aidesParType,
      aides: aides.map(({ reunion, ...a }) => ({ ...s.aide(a), reunion_date: s.jour(reunion.date) })),
      versements_hors_reunion: horsReunion.map(({ membre, ...c }) => ({
        ...s.cotisation(c),
        membre_nom: `${membre.prenom} ${membre.nom}`,
      })),
      remises: remises.map(({ reunion, ...x }) => ({ ...s.remise(x), reunion_date: s.jour(reunion.date) })),
    });
  } catch (e) { next(e); }
});

module.exports = router;
