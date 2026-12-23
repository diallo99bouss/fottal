import type { LucideIcon } from "lucide-react";

// ---------- Navigation ----------
export interface NavItem {
  title: string;
  href: string;
  icon?: LucideIcon;
  badge?: string | number;
  children?: NavItem[];
  roles?: Role[]; // visible seulement pour ces rôles (tous si absent)
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

// ---------- Données de l'API Express ----------
// superadmin : administre l'application ; admin : président d'une association ; agent : gérant
export type Role = "superadmin" | "admin" | "agent";

// Association de l'utilisateur connecté (réglages utiles partout)
export interface AssociationInfo {
  id: number;
  nom: string;
  montant_cotisation: number; // cotisation par réunion
  intervalle_mois: number; // mois entre deux réunions
}

export interface Utilisateur {
  id: number;
  nom: string;
  email?: string;
  role: Role;
  association_id: number | null;
  association: AssociationInfo | null;
}

// Compte de connexion (gestion des comptes)
export interface Compte {
  id: number;
  nom: string;
  email: string;
  role: Role;
  telephone: string | null;
  adresse: string | null;
  ville: string | null;
  association_id: number | null;
  cree_le: string;
}

// ---------- Règlement (Lois et règles) ----------
export interface Article {
  titre?: string;
  texte: string;
}

export interface SectionReglement {
  titre: string;
  articles: Article[];
}

export interface Reglement {
  introduction: string;
  misAJourLe: string | null;
  sections: SectionReglement[];
}

export interface AssociationDetail extends AssociationInfo {
  reglement: Reglement | null;
  cree_le: string;
}

// Ligne de la liste des associations (espace super-admin)
export interface AssociationResume {
  id: number;
  nom: string;
  actif: boolean;
  cree_le: string;
  montant_cotisation: number;
  intervalle_mois: number;
  membres: number;
  reunions: number;
  comptes: number;
  agents: number;
  derniere_reunion: string | null;
  administrateurs: string | null; // noms de tous les administrateurs
  // Président (premier administrateur) et ses coordonnées
  president: string | null;
  president_telephone: string | null;
  president_ville: string | null;
}

export interface Membre {
  id: number;
  prenom: string;
  nom: string;
  telephone: string | null;
  email: string | null;
  ville: string | null;
  bolondha_id: number | null;
  bolondha: string | null; // nom de la bolondha
  date_adhesion: string;
  actif: boolean;
  reunions_dues: number; // réunions passées pas entièrement payées
  total_attendu: number; // cotisations attendues depuis l'adhésion
  total_paye: number; // tout ce qu'il a versé
  montant_du: number; // attendu − payé, si positif
  avance: number; // payé − attendu, si positif
}

export interface Bolondha {
  id: number;
  nom: string;
  nb_membres: number;
}

export interface LigneHistorique {
  id: number;
  date: string;
  lieu: string | null;
  montant: number;
  couvert: number; // part réglée (versements répartis du plus ancien retard au plus récent)
  cotisation_id: number | null;
  montant_paye: number | null;
  paye_le: string | null;
  mode: string | null;
}

// Versement fait en dehors d'une réunion (virement, espèces remises entre deux réunions…)
export interface VersementHorsReunion {
  id: number;
  montant: number;
  mode: string;
  paye_le: string;
  commentaire: string | null;
  enregistre_par: string | null;
}

export interface MembreDetail extends Membre {
  historique: LigneHistorique[];
  versements_hors_reunion: VersementHorsReunion[];
}

export interface Reunion {
  id: number;
  date: string;
  lieu: string | null;
  notes: string | null;
  montant: number;
  attendus: number;
  payes: number;
  partiels: number; // versements inférieurs à la cotisation
  encaisse: number;
  reste: number; // cotisations encore dues
  total_aides: number;
  restant: number; // encaissé − aides : l'argent à confier
  // Restant confié à une ou plusieurs personnes
  total_remis: number;
  a_confier: number; // restant − total confié (négatif : on a confié plus que le restant)
  depositaires: string | null; // « Moussa Bah, Awa Ba »
}

export interface Remise {
  id: number;
  reunion_id: number;
  membre_id: number | null;
  depositaire_nom: string;
  montant: number;
  remis_le: string;
}

export type TypeAide = "maladie" | "deces" | "autre";

export interface Aide {
  id: number;
  reunion_id: number;
  type: TypeAide;
  membre_id: number | null;
  beneficiaire_nom: string;
  motif: string | null;
  montant: number;
  cree_le: string;
}

export interface MembreReunion {
  id: number;
  prenom: string;
  nom: string;
  telephone: string | null;
  couvert: number; // part de cette réunion réglée
  du_cumule: number; // tout ce qu'il doit jusqu'à cette réunion incluse (retards + jour)
  cotisation_id: number | null;
  montant_paye: number | null;
  paye_le: string | null;
  mode: string | null;
}

export interface ReunionDetail extends Reunion {
  aides: Aide[];
  remises: Remise[];
  membres: MembreReunion[];
}

export interface Tableau {
  membres: number;
  en_caisse: number;
  aides_versees: number;
  restant_du: number;
  prochaine_reunion: Reunion | null;
  date_conseillee: string | null;
}

// Demande d'accès reçue par la page commerciale (espace super-admin)
export interface DemandeAcces {
  id: number;
  association_nom: string;
  nom: string;
  telephone: string;
  email: string | null;
  ville: string | null;
  nombre_membres: number | null;
  message: string | null;
  statut: "nouvelle" | "traitee";
  cree_le: string;
}

// Rapport financier annuel (GET /api/rapports/annuel)
export interface RapportAnnuel {
  annee: number;
  annees: number[];
  totaux: {
    reunions: number;
    encaisse: number;
    aides: number;
    restant: number;
    confie: number;
    hors_reunion: number; // versements faits en dehors des réunions
    reste_du_reunions: number; // cotisations de l'année encore dues
    membres_actifs: number;
    nouveaux_membres: number;
    restant_du_aujourdhui: number; // toutes années confondues
  };
  reunions: Reunion[];
  aides_par_type: { type: TypeAide; nombre: number; montant: number }[];
  aides: (Aide & { reunion_date: string })[];
  remises: (Remise & { reunion_date: string })[];
  versements_hors_reunion: (Omit<VersementHorsReunion, "enregistre_par"> & { membre_nom: string })[];
}

// Liste de tous les versements (GET /api/cotisations)
export interface VersementListe {
  id: number;
  montant: number;
  mode: string;
  paye_le: string;
  commentaire: string | null;
  membre_id: number;
  membre_nom: string;
  reunion: { id: number; date: string; lieu: string | null } | null; // null = hors réunion
  enregistre_par: string | null;
}

export interface ListeCotisations {
  versements: VersementListe[];
  totaux: { nombre: number; total: number; en_reunion: number; hors_reunion: number };
}
