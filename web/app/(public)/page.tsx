import type { Metadata } from "next";
import { VitrineView } from "./view";

export const metadata: Metadata = {
  title: { absolute: "FOTTAL — la caisse de votre association, simple et transparente" },
  description:
    "FOTTAL gère les membres, les réunions et les cotisations de votre association : versements libres, retards calculés automatiquement, aides maladie et décès, restant confié. Sur ordinateur et téléphone.",
  // La page commerciale doit être trouvée par les moteurs de recherche (le reste de l'appli ne l'est pas)
  robots: { index: true, follow: true },
};

export default function VitrinePage() {
  return <VitrineView />;
}
