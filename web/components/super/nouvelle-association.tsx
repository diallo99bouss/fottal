"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { api, errMsg } from "@/lib/api";
import { useState } from "react";
import { toast } from "sonner";

// Création d'une association et du compte de son président (administrateur)
export interface ValeursInitiales {
  nom?: string;
  admin?: { nom?: string; email?: string; telephone?: string; ville?: string };
}

export function NouvelleAssociation({
  onClose,
  onSaved,
  initial,
}: {
  onClose: () => void;
  onSaved: () => void;
  initial?: ValeursInitiales;
}) {
  const [f, setF] = useState({ nom: initial?.nom ?? "", montant_cotisation: "30", intervalle_mois: "2" });
  const [admin, setAdmin] = useState({
    nom: initial?.admin?.nom ?? "",
    email: initial?.admin?.email ?? "",
    motDePasse: "",
    telephone: initial?.admin?.telephone ?? "",
    adresse: "",
    ville: initial?.admin?.ville ?? "",
  });
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api("POST", "/superadmin/associations", { ...f, admin });
      toast.success(`Association « ${f.nom} » créée`);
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
      title="Nouvelle association"
      description="Le président pourra ensuite créer les comptes de ses gérants."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="form-asso" isLoading={loading}>
            Créer l&apos;association
          </Button>
        </>
      }
    >
      <form id="form-asso" onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Input id="a-nom" label="Nom de l'association" required value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} />
        </div>
        <Input
          id="a-montant"
          label="Cotisation par réunion (€)"
          type="number"
          min={0}
          step="0.01"
          required
          value={f.montant_cotisation}
          onChange={(e) => setF({ ...f, montant_cotisation: e.target.value })}
        />
        <Select
          id="a-intervalle"
          label="Une réunion tous les…"
          value={f.intervalle_mois}
          onChange={(e) => setF({ ...f, intervalle_mois: e.target.value })}
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n === 1 ? "mois" : `${n} mois`}
            </option>
          ))}
        </Select>

        <p className="border-t border-border pt-4 text-sm font-semibold sm:col-span-2">Président (administrateur)</p>
        <Input id="a-pnom" label="Nom" required value={admin.nom} onChange={(e) => setAdmin({ ...admin, nom: e.target.value })} />
        <Input
          id="a-pemail"
          label="Email de connexion"
          type="email"
          required
          autoComplete="off"
          value={admin.email}
          onChange={(e) => setAdmin({ ...admin, email: e.target.value })}
        />
        <Input
          id="a-ptel"
          label="Téléphone"
          type="tel"
          value={admin.telephone}
          onChange={(e) => setAdmin({ ...admin, telephone: e.target.value })}
        />
        <Input id="a-pville" label="Ville" value={admin.ville} onChange={(e) => setAdmin({ ...admin, ville: e.target.value })} />
        <div className="sm:col-span-2">
          <Input
            id="a-padresse"
            label="Adresse"
            placeholder="N°, rue, code postal"
            value={admin.adresse}
            onChange={(e) => setAdmin({ ...admin, adresse: e.target.value })}
          />
        </div>
        <div className="sm:col-span-2">
          <Input
            id="a-pmdp"
            label="Mot de passe provisoire"
            type="password"
            minLength={8}
            required
            autoComplete="new-password"
            value={admin.motDePasse}
            onChange={(e) => setAdmin({ ...admin, motDePasse: e.target.value })}
            hint="8 caractères minimum, à communiquer au président"
          />
        </div>
      </form>
    </Modal>
  );
}
