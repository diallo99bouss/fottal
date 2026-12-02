"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { api, errMsg } from "@/lib/api";
import { CheckCircle2, Send } from "lucide-react";
import { useState } from "react";

const VIDE = { association_nom: "", nom: "", telephone: "", email: "", ville: "", nombre_membres: "", message: "", site_web: "" };

// Formulaire public « Demander un accès » : la demande arrive dans l'espace super-admin
export function DemandeAcces() {
  const [f, setF] = useState(VIDE);
  const [loading, setLoading] = useState(false);
  const [erreur, setErreur] = useState("");
  const [envoye, setEnvoye] = useState(false);
  const set = (k: keyof typeof VIDE) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErreur("");
    setLoading(true);
    try {
      await api("POST", "/demandes", f);
      setEnvoye(true);
      setF(VIDE);
    } catch (ex) {
      setErreur(errMsg(ex));
    } finally {
      setLoading(false);
    }
  }

  if (envoye) {
    return (
      <div role="status" className="flex flex-col items-center gap-3 rounded-xl border border-success/30 bg-success/10 px-6 py-10 text-center">
        <CheckCircle2 className="h-10 w-10 text-success" aria-hidden="true" />
        <p className="text-lg font-semibold">Merci, votre demande est envoyée !</p>
        <p className="max-w-md text-sm text-muted-foreground">
          Nous vous recontactons rapidement pour créer l&apos;espace de votre association et le compte de votre
          président.
        </p>
        <Button variant="outline" size="sm" onClick={() => setEnvoye(false)}>
          Envoyer une autre demande
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Input id="d-asso" label="Nom de l'association *" required maxLength={150} value={f.association_nom} onChange={set("association_nom")} />
      </div>
      <Input id="d-nom" label="Votre nom *" required maxLength={150} autoComplete="name" value={f.nom} onChange={set("nom")} />
      <Input id="d-tel" label="Téléphone *" type="tel" required maxLength={40} autoComplete="tel" value={f.telephone} onChange={set("telephone")} />
      <Input id="d-email" label="Email" type="email" maxLength={200} autoComplete="email" value={f.email} onChange={set("email")} />
      <Input id="d-ville" label="Ville" maxLength={100} value={f.ville} onChange={set("ville")} />
      <div className="sm:col-span-2">
        <Input
          id="d-membres"
          label="Nombre de membres (environ)"
          type="number"
          min={0}
          value={f.nombre_membres}
          onChange={set("nombre_membres")}
        />
      </div>
      <div className="sm:col-span-2">
        <Textarea
          id="d-message"
          label="Message"
          rows={3}
          maxLength={2000}
          placeholder="Comment fonctionne votre caisse aujourd'hui ? Vos questions…"
          value={f.message}
          onChange={set("message")}
        />
      </div>
      {/* Champ piège invisible : seuls les robots le remplissent */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="d-site">Site web</label>
        <input id="d-site" tabIndex={-1} autoComplete="off" value={f.site_web} onChange={set("site_web")} />
      </div>
      {erreur && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive sm:col-span-2">
          {erreur}
        </p>
      )}
      <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">* champs obligatoires. Vos coordonnées servent uniquement à vous recontacter.</p>
        <Button type="submit" size="lg" isLoading={loading}>
          <Send className="h-4 w-4" />
          Envoyer ma demande
        </Button>
      </div>
    </form>
  );
}
