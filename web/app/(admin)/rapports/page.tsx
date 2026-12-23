import type { Metadata } from "next";
import { RapportsView } from "./view";

export const metadata: Metadata = { title: "Rapports" };

export default function RapportsPage() {
  return <RapportsView />;
}
