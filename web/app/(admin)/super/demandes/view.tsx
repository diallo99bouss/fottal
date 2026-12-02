"use client";

import { ErrorBox } from "@/components/caisse/shared";
import { PageHeader } from "@/components/layout/page-header";
import { NouvelleAssociation } from "@/components/super/nouvelle-association";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmModal } from "@/components/ui/modal";
import { Pagination, usePagination } from "@/components/ui/pagination";
import { SkeletonTable } from "@/components/ui/skeleton";
import { api, errMsg } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import type { DemandeAcces } from "@/types";
import { Building2, Check, Inbox, Mail, MapPin, Phone, RotateCcw, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

// Demandes d'accès envoyées depuis la page commerciale
export function DemandesView() {
  const { data: demandes, error, reload } = useApi<DemandeAcces[]>("/superadmin/demandes");
  const [filtre, setFiltre] = useState<"nouvelle" | "traitee" | "">("nouvelle");
  const affichees = demandes?.filter((d) => !filtre || d.statut === filtre);
  const pg = usePagination(affichees, { resetKey: filtre });
  const [aCreer, setACreer] = useState<DemandeAcces | null>(null);
  const [aSupprimer, setASupprimer] = useState<DemandeAcces | null>(null);
  const [busy, setBusy] = useState(false);
  const nouvelles = demandes?.filter((d) => d.statut === "nouvelle").length ?? 0;

  async function statut(d: DemandeAcces, s: "nouvelle" | "traitee", message?: string) {
    try {
      await api("PUT", `/superadmin/demandes/${d.id}`, { statut: s });
      if (message) toast.success(message);
      reload();
    } catch (ex) {
      toast.error(errMsg(ex));
    }
  }

  async function supprimer() {
    if (!aSupprimer) return;
    setBusy(true);
    try {
      await api("DELETE", `/superadmin/demandes/${aSupprimer.id}`);
      toast.success("Demande supprimée");
      setASupprimer(null);
      reload();
    } catch (ex) {
      toast.error(errMsg(ex));
    } finally {
      setBusy(false);
    }
  }

  const onglet = (valeur: typeof filtre, label: string) => (
    <button
      type="button"
      onClick={() => setFiltre(valeur)}
      aria-pressed={filtre === valeur}
      className={
        filtre === valeur
          ? "rounded-md bg-card px-3 py-1.5 text-sm font-medium shadow-card"
          : "rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground"
      }
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Demandes d'accès"
        description={demandes ? `${nouvelles} nouvelle${nouvelles > 1 ? "s" : ""} demande${nouvelles > 1 ? "s" : ""} à traiter` : "Chargement…"}
      />

      <div className="flex w-fit gap-1 rounded-lg bg-muted p-1" role="group" aria-label="Filtrer les demandes">
        {onglet("nouvelle", `À traiter (${nouvelles})`)}
        {onglet("traitee", "Traitées")}
        {onglet("", "Toutes")}
      </div>

      {error && <ErrorBox message={error} />}

      {!affichees ? (
        !error && <SkeletonTable rows={3} />
      ) : affichees.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-8 w-8" />}
          title={filtre === "nouvelle" ? "Aucune demande à traiter" : "Aucune demande"}
          description="Les demandes envoyées depuis la page commerciale apparaissent ici."
        />
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border">
            {pg.pageItems.map((d) => (
              <li key={d.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 space-y-1.5">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{d.association_nom}</span>
                    {d.statut === "nouvelle" ? <Badge variant="warning">Nouvelle</Badge> : <Badge variant="success">Traitée</Badge>}
                    <span className="text-xs text-muted-foreground">reçue le {fmtDate(d.cree_le)}</span>
                  </p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="font-medium text-foreground">{d.nom}</span>
                    <a href={`tel:${d.telephone}`} className="inline-flex items-center gap-1 hover:text-primary">
                      <Phone className="h-3.5 w-3.5" />
                      {d.telephone}
                    </a>
                    {d.email && (
                      <a href={`mailto:${d.email}`} className="inline-flex items-center gap-1 hover:text-primary">
                        <Mail className="h-3.5 w-3.5" />
                        {d.email}
                      </a>
                    )}
                    {d.ville && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {d.ville}
                      </span>
                    )}
                    {d.nombre_membres !== null && (
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />~{d.nombre_membres} membres
                      </span>
                    )}
                  </div>
                  {d.message && <p className="max-w-3xl whitespace-pre-line text-sm">{d.message}</p>}
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {d.statut === "nouvelle" ? (
                    <>
                      <Button size="sm" onClick={() => setACreer(d)}>
                        <Building2 className="h-4 w-4" />
                        Créer l&apos;association
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => statut(d, "traitee", "Demande marquée comme traitée")}>
                        <Check className="h-4 w-4" />
                        Traitée
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" variant="ghost" onClick={() => statut(d, "nouvelle")}>
                      <RotateCcw className="h-4 w-4" />
                      Remettre à traiter
                    </Button>
                  )}
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    aria-label={`Supprimer la demande de ${d.association_nom}`}
                    title="Supprimer"
                    className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setASupprimer(d)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
          <Pagination {...pg} />
        </Card>
      )}

      {aCreer && (
        <NouvelleAssociation
          initial={{
            nom: aCreer.association_nom,
            admin: { nom: aCreer.nom, email: aCreer.email ?? "", telephone: aCreer.telephone, ville: aCreer.ville ?? "" },
          }}
          onClose={() => setACreer(null)}
          // L'association est créée : la demande passe en « traitée »
          onSaved={() => statut(aCreer, "traitee")}
        />
      )}
      <ConfirmModal
        open={!!aSupprimer}
        onClose={() => setASupprimer(null)}
        onConfirm={supprimer}
        loading={busy}
        title="Supprimer cette demande ?"
        message={aSupprimer ? `La demande de « ${aSupprimer.association_nom} » sera supprimée définitivement.` : ""}
        confirmLabel="Supprimer"
      />
    </div>
  );
}
