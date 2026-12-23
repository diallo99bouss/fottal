// Rapports exportables : situation des membres, bilan d'une réunion, rapport financier annuel
"use client";

import { eurPdf, nomFichier, nouveauPdf, telechargerCsv, textePdf } from "./export";
import { fmtDate, nomComplet, TYPES_AIDE } from "./format";
import type { ListeCotisations, Membre, RapportAnnuel, ReunionDetail } from "@/types";

const MODES_PDF: Record<string, string> = { especes: "Espèces", virement: "Virement", autre: "Autre" };

const situation = (m: Membre) => (!m.actif ? "Inactif" : m.montant_du > 0 ? "Pas à jour" : "À jour");

// ---------- Situation des membres ----------

export async function pdfSituationMembres(membres: Membre[], association: string | null, filtres: string) {
  const actifs = membres.filter((m) => m.actif);
  const aJour = actifs.filter((m) => m.montant_du <= 0).length;
  const totalDu = membres.reduce((t, m) => t + m.montant_du, 0);
  const totalVerse = membres.reduce((t, m) => t + m.total_paye, 0);

  const pdf = await nouveauPdf({
    titre: "Situation des membres",
    sousTitre: `${membres.length} membre${membres.length > 1 ? "s" : ""} · ${aJour} à jour · ${actifs.length - aJour} pas à jour${filtres ? ` · ${filtres}` : ""}`,
    association,
    paysage: true,
  });
  pdf.tableau({
    head: [["Membre", "Bolondha", "Ville", "Téléphone", "Adhésion", "Attendu", "Versé", "Reste dû", "Avance", "Situation"]],
    body: membres.map((m) => [
      textePdf(nomComplet(m)),
      textePdf(m.bolondha ?? "-"),
      textePdf(m.ville ?? "-"),
      textePdf(m.telephone ?? "-"),
      textePdf(fmtDate(m.date_adhesion)),
      eurPdf(m.total_attendu),
      eurPdf(m.total_paye),
      m.montant_du > 0 ? eurPdf(m.montant_du) : "-",
      m.avance > 0 ? eurPdf(m.avance) : "-",
      textePdf(situation(m)),
    ]),
    foot: [["Total", "", "", "", "", "", eurPdf(totalVerse), eurPdf(totalDu), "", ""]],
    columnStyles: { 5: { halign: "right" }, 6: { halign: "right" }, 7: { halign: "right" }, 8: { halign: "right" } },
    didParseCell: (d) => {
      // « Pas à jour » en rouge, « À jour » en vert
      if (d.section === "body" && d.column.index === 9) {
        const t = String(d.cell.raw);
        if (t === "Pas à jour") d.cell.styles.textColor = [220, 38, 38];
        if (t === "À jour") d.cell.styles.textColor = [5, 150, 105];
      }
    },
  });
  pdf.enregistrer(nomFichier("situation-membres", association ?? ""));
}

export function csvSituationMembres(membres: Membre[], association: string | null) {
  telechargerCsv(
    nomFichier("situation-membres", association ?? ""),
    ["Prénom", "Nom", "Bolondha", "Ville", "Téléphone", "Email", "Adhésion", "Statut", "Attendu (€)", "Versé (€)", "Reste dû (€)", "Avance (€)", "Réunions non réglées", "Situation"],
    membres.map((m) => [
      m.prenom,
      m.nom,
      m.bolondha,
      m.ville,
      m.telephone,
      m.email,
      m.date_adhesion,
      m.actif ? "Actif" : "Inactif",
      m.total_attendu,
      m.total_paye,
      m.montant_du,
      m.avance,
      m.reunions_dues,
      situation(m),
    ]),
  );
}

// ---------- Bilan d'une réunion ----------

export async function pdfBilanReunion(r: ReunionDetail, association: string | null) {
  const pdf = await nouveauPdf({
    titre: `Bilan de la réunion du ${fmtDate(r.date)}`,
    sousTitre: `${r.lieu || "Lieu non précisé"} · cotisation ${eurPdf(r.montant)} · ${r.payes}/${r.attendus} réglées`,
    association,
  });

  pdf.titreSection("Bilan");
  pdf.lignes([
    ["Cotisations encaissées", eurPdf(r.encaisse)],
    ["Aides versées", r.total_aides > 0 ? `- ${eurPdf(r.total_aides)}` : eurPdf(0)],
    ["Restant", eurPdf(r.restant)],
    ["Confié", eurPdf(r.total_remis)],
    ...(r.a_confier !== 0 ? ([["Reste à confier", eurPdf(r.a_confier)]] as [string, string][]) : []),
  ]);

  pdf.titreSection("Cotisations");
  pdf.tableau({
    head: [["Membre", "Versé ce jour", "Réglé pour cette réunion", "Statut"]],
    body: r.membres.map((m) => {
      const statut = m.couvert >= r.montant ? "Réglée" : m.couvert > 0 ? "Partielle" : "Non payée";
      return [
        textePdf(nomComplet(m)),
        m.montant_paye !== null ? eurPdf(m.montant_paye) : "-",
        `${eurPdf(m.couvert)} / ${eurPdf(r.montant)}`,
        statut,
      ];
    }),
    foot: [["Total", eurPdf(r.encaisse), "", ""]],
    columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } },
    didParseCell: (d) => {
      if (d.section === "body" && d.column.index === 3) {
        const t = String(d.cell.raw);
        if (t === "Non payée") d.cell.styles.textColor = [220, 38, 38];
        if (t === "Partielle") d.cell.styles.textColor = [217, 119, 6];
        if (t === "Réglée") d.cell.styles.textColor = [5, 150, 105];
      }
    },
  });

  if (r.aides.length > 0) {
    pdf.titreSection("Aides versées");
    pdf.tableau({
      head: [["Bénéficiaire", "Type", "Motif", "Montant"]],
      body: r.aides.map((a) => [textePdf(a.beneficiaire_nom), TYPES_AIDE[a.type], textePdf(a.motif ?? "-"), eurPdf(a.montant)]),
      foot: [["Total", "", "", eurPdf(r.total_aides)]],
      columnStyles: { 3: { halign: "right" } },
    });
  }

  if (r.remises.length > 0) {
    pdf.titreSection("Restant confié à");
    pdf.tableau({
      head: [["Personne", "Date", "Montant"]],
      body: r.remises.map((x) => [textePdf(x.depositaire_nom), textePdf(fmtDate(x.remis_le)), eurPdf(x.montant)]),
      foot: [["Total", "", eurPdf(r.total_remis)]],
      columnStyles: { 2: { halign: "right" } },
    });
  }

  if (r.notes) {
    pdf.titreSection("Ordre du jour / notes");
    pdf.doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(17, 24, 39);
    const lignes = pdf.doc.splitTextToSize(textePdf(r.notes), pdf.largeur);
    pdf.doc.text(lignes, pdf.marge, pdf.y + 4);
  }

  pdf.enregistrer(nomFichier("bilan-reunion", r.date, association ?? ""));
}

// ---------- Rapport financier annuel ----------

export async function pdfRapportAnnuel(rap: RapportAnnuel, association: string | null) {
  const t = rap.totaux;
  const pdf = await nouveauPdf({
    titre: `Rapport financier ${rap.annee}`,
    sousTitre: `${t.reunions} réunion${t.reunions > 1 ? "s" : ""} · ${t.membres_actifs} membres actifs · ${t.nouveaux_membres} nouveau${t.nouveaux_membres > 1 ? "x" : ""} membre${t.nouveaux_membres > 1 ? "s" : ""} dans l'année`,
    association,
  });

  pdf.titreSection("Synthèse");
  pdf.lignes([
    ["Cotisations encaissées", eurPdf(t.encaisse)],
    ["Aides versées", t.aides > 0 ? `- ${eurPdf(t.aides)}` : eurPdf(0)],
    ["Restant des réunions", eurPdf(t.restant)],
    ["Restant confié aux membres", eurPdf(t.confie)],
    ["Versements hors réunion (comptés dans les soldes)", eurPdf(t.hors_reunion)],
    ["Cotisations de l'année encore dues", eurPdf(t.reste_du_reunions)],
    ["Reste dû par les membres aujourd'hui (toutes années)", eurPdf(t.restant_du_aujourdhui)],
  ]);

  pdf.titreSection("Réunions");
  pdf.tableau({
    head: [["Date", "Lieu", "Réglées", "Encaissé", "Aides", "Restant", "Confié à"]],
    body: rap.reunions.map((r) => [
      textePdf(fmtDate(r.date)),
      textePdf(r.lieu ?? "-"),
      `${r.payes}/${r.attendus}`,
      eurPdf(r.encaisse),
      r.total_aides > 0 ? eurPdf(r.total_aides) : "-",
      eurPdf(r.restant),
      textePdf(r.depositaires ?? "-"),
    ]),
    foot: [["Total", "", "", eurPdf(t.encaisse), eurPdf(t.aides), eurPdf(t.restant), ""]],
    columnStyles: { 3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right" } },
  });

  if (rap.aides_par_type.length > 0) {
    pdf.titreSection("Aides par type");
    pdf.tableau({
      head: [["Type", "Nombre", "Montant"]],
      body: rap.aides_par_type.map((a) => [TYPES_AIDE[a.type], String(a.nombre), eurPdf(a.montant)]),
      foot: [["Total", String(rap.aides.length), eurPdf(t.aides)]],
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } },
    });
    pdf.titreSection("Détail des aides");
    pdf.tableau({
      head: [["Réunion", "Bénéficiaire", "Type", "Motif", "Montant"]],
      body: rap.aides.map((a) => [
        textePdf(fmtDate(a.reunion_date)),
        textePdf(a.beneficiaire_nom),
        TYPES_AIDE[a.type],
        textePdf(a.motif ?? "-"),
        eurPdf(a.montant),
      ]),
      columnStyles: { 4: { halign: "right" } },
    });
  }

  if (rap.versements_hors_reunion.length > 0) {
    pdf.titreSection("Versements hors réunion");
    pdf.tableau({
      head: [["Date", "Membre", "Mode", "Commentaire", "Montant"]],
      body: rap.versements_hors_reunion.map((v) => [
        textePdf(fmtDate(v.paye_le)),
        textePdf(v.membre_nom),
        textePdf(MODES_PDF[v.mode] ?? v.mode),
        textePdf(v.commentaire ?? "-"),
        eurPdf(v.montant),
      ]),
      foot: [["Total", "", "", "", eurPdf(t.hors_reunion)]],
      columnStyles: { 4: { halign: "right" } },
    });
  }

  if (rap.remises.length > 0) {
    pdf.titreSection("Restants confiés");
    pdf.tableau({
      head: [["Réunion", "Personne", "Montant"]],
      body: rap.remises.map((x) => [textePdf(fmtDate(x.reunion_date)), textePdf(x.depositaire_nom), eurPdf(x.montant)]),
      foot: [["Total", "", eurPdf(t.confie)]],
      columnStyles: { 2: { halign: "right" } },
    });
  }

  pdf.enregistrer(nomFichier("rapport-financier", rap.annee, association ?? ""));
}

export function csvRapportAnnuel(rap: RapportAnnuel, association: string | null) {
  telechargerCsv(
    nomFichier("rapport-financier", rap.annee, association ?? ""),
    ["Date", "Lieu", "Cotisation (€)", "Membres attendus", "Réglées", "Partielles", "Encaissé (€)", "Aides (€)", "Restant (€)", "Confié (€)", "Confié à", "Encore dû (€)"],
    rap.reunions.map((r) => [
      r.date,
      r.lieu,
      r.montant,
      r.attendus,
      r.payes,
      r.partiels,
      r.encaisse,
      r.total_aides,
      r.restant,
      r.total_remis,
      r.depositaires,
      r.reste,
    ]),
  );
}

// ---------- Liste des cotisations (page Cotisations) ----------

export async function pdfListeCotisations(liste: ListeCotisations, association: string | null, filtres: string) {
  const t = liste.totaux;
  const pdf = await nouveauPdf({
    titre: "Cotisations versées",
    sousTitre: `${t.nombre} versement${t.nombre > 1 ? "s" : ""} · total ${eurPdf(t.total)} (dont ${eurPdf(t.en_reunion)} en réunion et ${eurPdf(t.hors_reunion)} hors réunion)${filtres ? ` · ${filtres}` : ""}`,
    association,
    paysage: true,
  });
  pdf.tableau({
    head: [["Date", "Membre", "Réunion", "Mode", "Commentaire", "Enregistré par", "Montant"]],
    body: liste.versements.map((x) => [
      textePdf(fmtDate(x.paye_le)),
      textePdf(x.membre_nom),
      textePdf(x.reunion ? `${fmtDate(x.reunion.date)}${x.reunion.lieu ? ` (${x.reunion.lieu})` : ""}` : "Hors réunion"),
      textePdf(MODES_PDF[x.mode] ?? x.mode),
      textePdf(x.commentaire ?? "-"),
      textePdf(x.enregistre_par ?? "-"),
      eurPdf(x.montant),
    ]),
    foot: [["Total", "", "", "", "", "", eurPdf(t.total)]],
    columnStyles: { 6: { halign: "right" } },
  });
  pdf.enregistrer(nomFichier("cotisations", association ?? ""));
}

export function csvListeCotisations(liste: ListeCotisations, association: string | null) {
  telechargerCsv(
    nomFichier("cotisations", association ?? ""),
    ["Date", "Membre", "Réunion", "Lieu", "Mode", "Commentaire", "Enregistré par", "Montant (€)"],
    liste.versements.map((x) => [
      x.paye_le.slice(0, 10),
      x.membre_nom,
      x.reunion ? x.reunion.date : "Hors réunion",
      x.reunion?.lieu ?? "",
      MODES_PDF[x.mode] ?? x.mode,
      x.commentaire,
      x.enregistre_par,
      x.montant,
    ]),
  );
}
