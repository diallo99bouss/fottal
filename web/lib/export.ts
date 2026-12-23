// Exports PDF (jsPDF) et Excel (CSV) générés dans le navigateur.
// Les bibliothèques PDF ne sont chargées qu'au moment d'un export (import dynamique).
"use client";

import type { jsPDF } from "jspdf";
import type { UserOptions } from "jspdf-autotable";
import { eur } from "./format";

const VERT: [number, number, number] = [10, 69, 51]; // #0A4533, vert profond FOTTAL
const CITRON_PALE: [number, number, number] = [242, 251, 222]; // #C8F366 très éclairci (lignes de total)
const GRIS: [number, number, number] = [107, 114, 128];

// Les polices standard du PDF ne connaissent pas certains caractères produits par le
// formatage français (espaces insécables fines, signe moins typographique) : on les remplace.
export const textePdf = (t: string | number | null | undefined) =>
  String(t ?? "")
    .replace(/[\u202f\u00a0]/g, " ")
    .replace(/\u2212/g, "-")
    .replace(/[\u2018\u2019]/g, "'");

export const eurPdf = (n: number | null | undefined) => textePdf(eur(n));

// « Situation membres - Fottal - 2026-12-23 » -> « situation-membres-fottal-2026-12-23 »
export function nomFichier(...parties: (string | number)[]) {
  const jour = new Date().toISOString().slice(0, 10);
  return [...parties, jour]
    .join("-")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function logoEnDataUrl(): Promise<string | null> {
  try {
    const r = await fetch("/brand/fottal-embleme.png");
    const blob = await r.blob();
    return await new Promise((ok) => {
      const lecteur = new FileReader();
      lecteur.onload = () => ok(String(lecteur.result));
      lecteur.onerror = () => ok(null);
      lecteur.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export interface DocumentPdf {
  doc: jsPDF;
  y: number; // position verticale courante (mm)
  largeur: number; // largeur utile de la page (mm)
  marge: number;
  tableau: (options: UserOptions) => void; // dessine un tableau et avance y
  titreSection: (texte: string) => void;
  lignes: (paires: [string, string][]) => void; // petites lignes « libellé : valeur »
  enregistrer: (nom: string) => void;
}

// Nouveau document : en-tête (logo, FOTTAL, association, titre, date d'édition)
export async function nouveauPdf({
  titre,
  sousTitre,
  association,
  paysage = false,
}: {
  titre: string;
  sousTitre?: string;
  association?: string | null;
  paysage?: boolean;
}): Promise<DocumentPdf> {
  const [{ jsPDF }, { default: autoTable }, logo] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
    logoEnDataUrl(),
  ]);
  const doc = new jsPDF({ orientation: paysage ? "landscape" : "portrait", unit: "mm", format: "a4" });
  const marge = 14;
  const largeurPage = doc.internal.pageSize.getWidth();
  const largeur = largeurPage - 2 * marge;

  if (logo) doc.addImage(logo, "PNG", marge, 10, 14, 14);
  doc.setFont("helvetica", "bold").setFontSize(15).setTextColor(...VERT);
  doc.text("FOTTAL", marge + (logo ? 17 : 0), 16);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...GRIS);
  if (association) doc.text(textePdf(association), marge + (logo ? 17 : 0), 21.5);
  doc.text(textePdf(`Édité le ${new Date().toLocaleDateString("fr-FR")}`), largeurPage - marge, 16, { align: "right" });

  doc.setFont("helvetica", "bold").setFontSize(16).setTextColor(17, 24, 39);
  doc.text(textePdf(titre), marge, 34);
  let y = 34;
  if (sousTitre) {
    doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(...GRIS);
    doc.text(textePdf(sousTitre), marge, 40);
    y = 40;
  }
  y += 6;

  const api: DocumentPdf = {
    doc,
    y,
    largeur,
    marge,
    tableau(options) {
      autoTable(doc, {
        startY: api.y,
        margin: { left: marge, right: marge },
        theme: "striped",
        styles: { font: "helvetica", fontSize: 9, cellPadding: 2, textColor: [17, 24, 39] },
        headStyles: { fillColor: VERT, textColor: [255, 255, 255], fontStyle: "bold" },
        footStyles: { fillColor: CITRON_PALE, textColor: VERT, fontStyle: "bold" },
        alternateRowStyles: { fillColor: [247, 246, 245] }, // #F7F6F5, blanc cassé
        ...options,
      });
      api.y = ((doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? api.y) + 8;
    },
    titreSection(texte) {
      if (api.y > doc.internal.pageSize.getHeight() - 40) {
        doc.addPage();
        api.y = 18;
      }
      doc.setFont("helvetica", "bold").setFontSize(12).setTextColor(...VERT);
      doc.text(textePdf(texte), marge, api.y);
      api.y += 4;
    },
    lignes(paires) {
      doc.setFontSize(10);
      for (const [libelle, valeur] of paires) {
        doc.setFont("helvetica", "normal").setTextColor(...GRIS);
        doc.text(textePdf(libelle), marge, api.y + 4);
        doc.setFont("helvetica", "bold").setTextColor(17, 24, 39);
        doc.text(textePdf(valeur), marge + largeur, api.y + 4, { align: "right" });
        api.y += 6;
      }
      api.y += 4;
    },
    enregistrer(nom) {
      // Pied de page : nom de l'outil et numéro de page
      const n = doc.getNumberOfPages();
      for (let i = 1; i <= n; i++) {
        doc.setPage(i);
        doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(...GRIS);
        const h = doc.internal.pageSize.getHeight();
        doc.text("FOTTAL - la caisse de votre association", marge, h - 8);
        doc.text(`Page ${i} / ${n}`, largeurPage - marge, h - 8, { align: "right" });
      }
      doc.save(`${nom}.pdf`);
    },
  };
  return api;
}

// ---------- Excel (CSV) ----------

// Format attendu par Excel en français : séparateur « ; », virgule décimale, BOM UTF-8 pour les accents
export const nombreCsv = (n: number | null | undefined) =>
  n === null || n === undefined ? "" : String(Math.round(n * 100) / 100).replace(".", ",");

function celluleCsv(v: string | number | null | undefined) {
  const t = typeof v === "number" ? nombreCsv(v) : String(v ?? "");
  return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function telechargerCsv(nom: string, entetes: string[], lignes: (string | number | null | undefined)[][]) {
  const contenu = [entetes, ...lignes].map((l) => l.map(celluleCsv).join(";")).join("\r\n");
  const blob = new Blob(["\ufeff" + contenu], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nom}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
