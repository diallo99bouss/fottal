import type { Metadata } from "next";
import { DemandesView } from "./view";

export const metadata: Metadata = { title: "Demandes d'accès" };

export default function DemandesPage() {
  return <DemandesView />;
}
