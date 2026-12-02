// Contenu de la page commerciale (adresse « / »). Modifier ici les textes et les tarifs.

export interface Formule {
  nom: string; // ex. « Essentiel »
  prix: string; // ex. « 5 000 FCFA » ou « Gratuit »
  periode?: string; // ex. « par mois »
  description?: string; // ex. « Pour les petites associations »
  inclus: string[]; // ce qui est compris
  miseEnAvant?: boolean; // formule recommandée (encadrée)
}

// Tarifs : liste vide = « Tarifs sur demande » (avec un bouton vers le formulaire)
// Toutes les fonctionnalités sont incluses dans chaque formule : seul le nombre de membres change.
const TOUT_INCLUS = [
  "Toutes les fonctionnalités",
  "Président et gérants en nombre illimité",
  "Réunions, cotisations, aides et remises illimitées",
  "Lois et règles de l'association",
  "Accès sur ordinateur et téléphone",
];

export const tarifs: Formule[] = [
  {
    nom: "Petite association",
    prix: "30 €",
    periode: "par an",
    description: "De 1 à 50 membres",
    inclus: TOUT_INCLUS,
  },
  {
    nom: "Grande association",
    prix: "60 €",
    periode: "par an",
    description: "Plus de 50 membres",
    inclus: TOUT_INCLUS,
  },
];

export const faq: { question: string; reponse: string }[] = [
  {
    question: "Faut-il installer quelque chose ?",
    reponse:
      "Non. FOTTAL fonctionne dans le navigateur, sur ordinateur comme sur téléphone. Il suffit d'une connexion internet.",
  },
  {
    question: "Les autres associations peuvent-elles voir nos données ?",
    reponse:
      "Non. Chaque association a son propre espace : ses membres, ses réunions et son argent ne sont visibles que par ses comptes.",
  },
  {
    question: "Notre cotisation n'est pas de 30 € tous les deux mois. Est-ce adapté ?",
    reponse:
      "Oui. Le président règle lui-même le montant de la cotisation par réunion et le nombre de mois entre deux réunions.",
  },
  {
    question: "Un membre peut-il payer une partie seulement, ou rattraper un retard ?",
    reponse:
      "Oui. Chaque versement est libre : FOTTAL règle d'abord les retards les plus anciens, puis la réunion du jour, et garde le surplus en avance.",
  },
  {
    question: "Qui peut encaisser les cotisations ?",
    reponse:
      "Le président et les gérants qu'il désigne. Le président garde seul la main sur les membres, les réunions et les réglages.",
  },
];
