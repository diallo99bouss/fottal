"use client";

import { BoutonsExport } from "@/components/caisse/boutons-export";
import { RowActions } from "@/components/caisse/row-actions";
import { ErrorBox } from "@/components/caisse/shared";
import { FormVersement } from "@/components/caisse/versements-hors-reunion";
import { PageHeader } from "@/components/layout/page-header";
import { useAuth } from "@/components/providers/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { ConfirmModal } from "@/components/ui/modal";
import { Pagination, usePagination } from "@/components/ui/pagination";
import { Select } from "@/components/ui/select";
import { SkeletonTable } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { api, errMsg } from "@/lib/api";
import { aujourdhui, eur, fmtDate } from "@/lib/format";
import { csvListeCotisations, pdfListeCotisations } from "@/lib/rapports";
import { useApi } from "@/lib/use-api";
import type { ListeCotisations, Membre, VersementListe } from "@/types";
import { CalendarDays, Landmark, Plus, Search, Wallet } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

const MODES: Record<string, string> = { especes: "Espèces", virement: "Virement", autre: "Autre" };

type Periode = "annee" | "mois" | "annee_prec" | "tout" | "perso";

// Période choisie -> dates du / au (AAAA-MM-JJ)
function bornes(p: Periode, du: string, au: string): [string, string] {
  const a = new Date().getFullYear();
  const auj = aujourdhui();
  if (p === "annee") return [`${a}-01-01`, `${a}-12-31`];
  if (p === "annee_prec") return [`${a - 1}-01-01`, `${a - 1}-12-31`];
  if (p === "mois") return [`${auj.slice(0, 7)}-01`, auj];
  if (p === "perso") return [du, au];
  return ["", ""];
}

// Tous les versements de l'association : en réunion et hors réunion
export function CotisationsView() {
  const { association } = useAuth();
  const [periode, setPeriode] = useState<Periode>("annee");
  const [du, setDu] = useState("");
  const [au, setAu] = useState("");
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [aModifier, setAModifier] = useState<VersementListe | null>(null);
  const [aSupprimer, setASupprimer] = useState<VersementListe | null>(null);
  const [busy, setBusy] = useState(false);

  const [debut, fin] = bornes(periode, du, au);
  const params = new URLSearchParams();
  if (debut) params.set("du", debut);
  if (fin) params.set("au", fin);
  if (type) params.set("type", type);
  const { data, error, reload } = useApi<ListeCotisations>("/cotisations" + (params.size ? `?${params}` : ""));
  const { data: membres } = useApi<Membre[]>("/membres");

  // Recherche par nom de membre, sur la liste reçue
  const recherche = q.trim().toLowerCase();
  const affiches = data?.versements.filter((x) => !recherche || x.membre_nom.toLowerCase().includes(recherche));
  const pg = usePagination(affiches, { resetKey: params.toString() + recherche });
  const somme = (f: (x: VersementListe) => boolean) => (affiches ?? []).filter(f).reduce((t, x) => t + x.montant, 0);
  const totaux = {
    nombre: affiches?.length ?? 0,
    total: somme(() => true),
    en_reunion: somme((x) => x.reunion !== null),
    hors_reunion: somme((x) => x.reunion === null),
  };

  const libellePeriode = {
    annee: `année ${new Date().getFullYear()}`,
    mois: "mois en cours",
    annee_prec: `année ${new Date().getFullYear() - 1}`,
    tout: "",
    perso: [du && `du ${fmtDate(du)}`, au && `au ${fmtDate(au)}`].filter(Boolean).join(" "),
  }[periode];
  const descriptionFiltres = [
    libellePeriode,
    type === "reunion" && "en réunion",
    type === "hors_reunion" && "hors réunion",
    recherche && `membre « ${q.trim()} »`,
  ]
    .filter(Boolean)
    .join(" · ");

  async function supprimer() {
    if (!aSupprimer) return;
    setBusy(true);
    try {
      await api("DELETE", `/membres/${aSupprimer.membre_id}/versements/${aSupprimer.id}`);
      toast.success("Versement supprimé");
      setASupprimer(null);
      reload();
    } catch (ex) {
      toast.error(errMsg(ex));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cotisations"
        description="Tous les versements des membres : pendant les réunions et en dehors"
        actions={
          <>
            <BoutonsExport
              disabled={!affiches || affiches.length === 0}
              onPdf={() => affiches && pdfListeCotisations({ versements: affiches, totaux }, association?.nom ?? null, descriptionFiltres)}
              onCsv={() => affiches && csvListeCotisations({ versements: affiches, totaux }, association?.nom ?? null)}
            />
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="h-4 w-4" />
              Enregistrer un versement
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
        <Select
          id="c-periode"
          aria-label="Période"
          containerClassName="lg:w-48"
          value={periode}
          onChange={(e) => setPeriode(e.target.value as Periode)}
        >
          <option value="annee">Cette année</option>
          <option value="mois">Ce mois-ci</option>
          <option value="annee_prec">Année précédente</option>
          <option value="tout">Tout</option>
          <option value="perso">Dates personnalisées</option>
        </Select>
        {periode === "perso" && (
          <>
            <Input id="c-du" type="date" aria-label="Du" value={du} max={au || undefined} onChange={(e) => setDu(e.target.value)} />
            <Input id="c-au" type="date" aria-label="Au" value={au} min={du || undefined} onChange={(e) => setAu(e.target.value)} />
          </>
        )}
        <Select id="c-type" aria-label="Type de versement" containerClassName="lg:w-48" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Tous les versements</option>
          <option value="reunion">En réunion</option>
          <option value="hors_reunion">Hors réunion</option>
        </Select>
        <div className="lg:w-72">
          <Input
            id="c-recherche"
            type="search"
            aria-label="Rechercher un membre"
            placeholder="Rechercher un membre"
            icon={<Search className="h-4 w-4" />}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
      </div>

      {data && (
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Total versé" value={eur(totaux.total)} icon={Wallet} tone="success" hint={`${totaux.nombre} versement${totaux.nombre > 1 ? "s" : ""}`} />
          <StatCard label="En réunion" value={eur(totaux.en_reunion)} icon={CalendarDays} tone="primary" />
          <StatCard label="Hors réunion" value={eur(totaux.hors_reunion)} icon={Landmark} tone="info" hint="virements, paiements entre deux réunions" />
        </div>
      )}

      {error && <ErrorBox message={error} />}

      {!affiches ? (
        !error && <SkeletonTable rows={5} />
      ) : affiches.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-8 w-8" />}
          title="Aucun versement"
          description="Aucun versement ne correspond à ces filtres."
          action={{ label: "Enregistrer un versement", onClick: () => setFormOpen(true) }}
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table w-full text-sm">
              <thead className="border-b border-border bg-muted/50 text-left text-muted-foreground">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Membre</th>
                  <th className="px-5 py-3">Versé</th>
                  <th className="px-5 py-3">Mode</th>
                  <th className="px-5 py-3">Commentaire</th>
                  <th className="px-5 py-3 text-right">Montant</th>
                  <th className="px-5 py-3 text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {pg.pageItems.map((x) => (
                  <tr key={x.id} className="border-b border-border hover:bg-muted/50">
                    <td className="whitespace-nowrap px-5 py-3">{fmtDate(x.paye_le)}</td>
                    <td className="px-5 py-3">
                      <Link href={`/membres/fiche?id=${x.membre_id}`} className="font-medium hover:text-primary hover:underline">
                        {x.membre_nom}
                      </Link>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      {x.reunion ? (
                        <Link href={`/reunions/fiche?id=${x.reunion.id}`} className="text-muted-foreground hover:text-primary hover:underline">
                          Réunion du {fmtDate(x.reunion.date)}
                        </Link>
                      ) : (
                        <Badge variant="info">Hors réunion</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{MODES[x.mode] ?? x.mode}</td>
                    <td className="max-w-[16rem] truncate px-5 py-3 text-muted-foreground">
                      {[x.commentaire, x.enregistre_par && `par ${x.enregistre_par}`].filter(Boolean).join(" · ") || "—"}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-semibold tabular-nums">{eur(x.montant)}</td>
                    <td className="px-3 py-3">
                      {/* Les versements de réunion se gèrent depuis la fiche de la réunion */}
                      {x.reunion === null && (
                        <RowActions label={`le versement de ${x.membre_nom}`} onEdit={() => setAModifier(x)} onDelete={() => setASupprimer(x)} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination {...pg} />
        </Card>
      )}

      {formOpen && (
        <FormVersement
          versement={null}
          membres={(membres ?? []).filter((m) => m.actif)}
          onClose={() => setFormOpen(false)}
          onSaved={reload}
        />
      )}
      {aModifier && (
        <FormVersement
          key={aModifier.id}
          versement={{ ...aModifier, enregistre_par: aModifier.enregistre_par }}
          url={`/membres/${aModifier.membre_id}/versements/${aModifier.id}`}
          onClose={() => setAModifier(null)}
          onSaved={reload}
        />
      )}
      <ConfirmModal
        open={!!aSupprimer}
        onClose={() => setASupprimer(null)}
        onConfirm={supprimer}
        loading={busy}
        title="Supprimer ce versement ?"
        message={aSupprimer ? `Le versement de ${eur(aSupprimer.montant)} de ${aSupprimer.membre_nom} sera retiré de son solde.` : ""}
        confirmLabel="Supprimer"
      />
    </div>
  );
}
