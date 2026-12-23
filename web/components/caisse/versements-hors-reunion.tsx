"use client";

import { RowActions } from "@/components/caisse/row-actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ConfirmModal, Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { api, errMsg } from "@/lib/api";
import { aujourdhui, eur, fmtDate, nomComplet } from "@/lib/format";
import type { Membre, MembreDetail, VersementHorsReunion } from "@/types";
import { Landmark, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

const MODES = { virement: "Virement", especes: "Espèces", autre: "Autre" } as const;

// Versements faits en dehors des réunions : comptés dans le solde du membre
// (ils règlent d'abord ses retards les plus anciens), pas dans le bilan d'une réunion.
export function VersementsHorsReunion({ membre, onChange }: { membre: MembreDetail; onChange: () => void }) {
  const [formOpen, setFormOpen] = useState(false);
  const [aModifier, setAModifier] = useState<VersementHorsReunion | null>(null);
  const [aSupprimer, setASupprimer] = useState<VersementHorsReunion | null>(null);
  const [busy, setBusy] = useState(false);
  const liste = membre.versements_hors_reunion;
  const total = liste.reduce((t, v) => t + v.montant, 0);
  const base = `/membres/${membre.id}/versements`;

  async function supprimer() {
    if (!aSupprimer) return;
    setBusy(true);
    try {
      await api("DELETE", `${base}/${aSupprimer.id}`);
      toast.success("Versement supprimé");
      setASupprimer(null);
      onChange();
    } catch (ex) {
      toast.error(errMsg(ex));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-muted-foreground" />
            Versements hors réunion
          </CardTitle>
          <CardDescription>
            Virements ou paiements faits entre deux réunions : ils comptent dans son solde.
            {liste.length > 0 && ` Total : ${eur(total)}.`}
          </CardDescription>
        </div>
        <Button size="sm" variant="outline" onClick={() => setFormOpen(true)}>
          <Plus className="h-4 w-4" />
          Ajouter un versement
        </Button>
      </CardHeader>
      <CardContent className="px-0 pb-0">
        {liste.length === 0 ? (
          <p className="px-5 pb-5 text-sm text-muted-foreground">Aucun versement hors réunion.</p>
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {liste.map((v) => (
              <li key={v.id} className="flex items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {fmtDate(v.paye_le)}
                    <Badge variant="info">{MODES[v.mode as keyof typeof MODES] ?? v.mode}</Badge>
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {[v.commentaire, v.enregistre_par && `enregistré par ${v.enregistre_par}`].filter(Boolean).join(" · ") || "—"}
                  </p>
                </div>
                <span className="font-semibold tabular-nums text-success">+ {eur(v.montant)}</span>
                <RowActions
                  label={`le versement du ${fmtDate(v.paye_le)}`}
                  onEdit={() => setAModifier(v)}
                  onDelete={() => setASupprimer(v)}
                />
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      {(formOpen || aModifier) && (
        <FormVersement
          key={aModifier?.id ?? "nouveau"}
          versement={aModifier}
          url={aModifier ? `${base}/${aModifier.id}` : base}
          onClose={() => {
            setFormOpen(false);
            setAModifier(null);
          }}
          onSaved={onChange}
        />
      )}
      <ConfirmModal
        open={!!aSupprimer}
        onClose={() => setASupprimer(null)}
        onConfirm={supprimer}
        loading={busy}
        title="Supprimer ce versement ?"
        message={aSupprimer ? `Le versement de ${eur(aSupprimer.montant)} du ${fmtDate(aSupprimer.paye_le)} sera retiré du solde du membre.` : ""}
        confirmLabel="Supprimer"
      />
    </Card>
  );
}

// Formulaire d'un versement hors réunion. Sans url, on choisit le membre dans la liste « membres »
// (page Cotisations) et le versement est enregistré pour lui.
export function FormVersement({
  versement,
  url,
  membres,
  onClose,
  onSaved,
}: {
  versement: VersementHorsReunion | null;
  url?: string;
  membres?: Membre[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const isNew = !versement;
  const [membreId, setMembreId] = useState("");
  const [f, setF] = useState({
    date: versement ? versement.paye_le.slice(0, 10) : aujourdhui(),
    montant: versement ? String(versement.montant) : "",
    mode: versement?.mode ?? "virement",
    commentaire: versement?.commentaire ?? "",
  });
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api(isNew ? "POST" : "PUT", url ?? `/membres/${membreId}/versements`, f);
      toast.success(isNew ? `${eur(Number(f.montant))} enregistrés` : "Versement modifié");
      onSaved();
      onClose();
    } catch (ex) {
      toast.error(errMsg(ex));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isNew ? "Versement hors réunion" : "Modifier le versement"}
      description="Il règle d'abord les retards les plus anciens du membre, puis ses prochaines réunions."
      className="max-w-md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="form-versement-hr" isLoading={loading}>
            Enregistrer
          </Button>
        </>
      }
    >
      <form id="form-versement-hr" onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        {!url && membres && (
          <div className="sm:col-span-2">
            <Select id="vh-membre" label="Membre" required value={membreId} onChange={(e) => setMembreId(e.target.value)}>
              <option value="">— Choisir un membre —</option>
              {membres.map((m) => (
                <option key={m.id} value={m.id}>
                  {nomComplet(m)}
                  {m.montant_du > 0 ? ` (doit ${eur(m.montant_du)})` : ""}
                </option>
              ))}
            </Select>
          </div>
        )}
        <Input
          id="vh-date"
          label="Date"
          type="date"
          required
          max={aujourdhui()}
          value={f.date}
          onChange={(e) => setF({ ...f, date: e.target.value })}
        />
        <Input
          id="vh-montant"
          label="Montant (€)"
          type="number"
          min={0.01}
          step="0.01"
          required
          value={f.montant}
          onChange={(e) => setF({ ...f, montant: e.target.value })}
        />
        <div className="sm:col-span-2">
          <Select id="vh-mode" label="Mode de paiement" value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })}>
            {Object.entries(MODES).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Input
            id="vh-commentaire"
            label="Commentaire (facultatif)"
            placeholder="ex. virement Wave, remis au président…"
            maxLength={300}
            value={f.commentaire}
            onChange={(e) => setF({ ...f, commentaire: e.target.value })}
          />
        </div>
      </form>
    </Modal>
  );
}
