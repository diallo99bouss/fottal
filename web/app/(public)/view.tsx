"use client";

import { BrandCredit } from "@/components/layout/footer";
import { useAuth } from "@/components/providers/auth-provider";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LogoMark } from "@/components/ui/logo";
import { DemandeAcces } from "@/components/vitrine/demande-acces";
import { accueilPour } from "@/config/navigation";
import { faq, tarifs } from "@/config/vitrine";
import { cn } from "@/lib/utils";
import {
  BookOpenCheck,
  CalendarClock,
  Check,
  ChevronDown,
  HandCoins,
  HandHeart,
  Lock,
  Menu,
  Moon,
  Smartphone,
  Sun,
  UserCog,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { useState } from "react";

const LIENS = [
  { href: "#fonctionnalites", label: "Fonctionnalités" },
  { href: "#comment", label: "Comment ça marche" },
  { href: "#tarifs", label: "Tarifs" },
  { href: "#faq", label: "Questions" },
];

const FONCTIONNALITES = [
  {
    icon: Users,
    titre: "Membres et bolondhas",
    texte: "Fiche de chaque membre, sa bolondha, sa ville, et sa situation : à jour ou pas, en un coup d'œil.",
  },
  {
    icon: Wallet,
    titre: "Cotisations à montant libre",
    texte: "15 €, 30 €, 50 €… chacun verse selon ses moyens. Le reste dû et les avances se calculent tout seuls.",
  },
  {
    icon: CalendarClock,
    titre: "Retards rattrapés automatiquement",
    texte: "Un versement règle d'abord les retards les plus anciens, puis la réunion du jour. Plus de calcul à la main.",
  },
  {
    icon: HandHeart,
    titre: "Aides maladie et décès",
    texte: "Enregistrez les aides décidées en réunion, pour un membre ou une personne extérieure, sans dépasser la caisse.",
  },
  {
    icon: HandCoins,
    titre: "Restant confié, en toute transparence",
    texte: "À la fin de la réunion, le restant est confié à une ou plusieurs personnes : qui, combien, et quand.",
  },
  {
    icon: BookOpenCheck,
    titre: "Lois et règles",
    texte: "Le règlement de votre association, rédigé par le président et consultable par tous les responsables.",
  },
  {
    icon: UserCog,
    titre: "Président et gérants",
    texte: "Le président gère tout ; les gérants encaissent pendant la réunion. Chacun son compte, chacun son rôle.",
  },
  {
    icon: Lock,
    titre: "Vos données restent chez vous",
    texte: "Chaque association a son espace séparé et sécurisé : personne d'autre ne voit vos membres ni votre argent.",
  },
];

const ETAPES = [
  { titre: "Demandez un accès", texte: "Remplissez le formulaire en bas de page : nom de l'association, votre nom, votre téléphone." },
  { titre: "Nous créons votre espace", texte: "Nous ouvrons l'espace de votre association et le compte de votre président." },
  { titre: "C'est parti", texte: "Le président ajoute les membres et les gérants, puis encaisse dès la prochaine réunion." },
];

export function VitrineView() {
  const { user } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const [menu, setMenu] = useState(false);
  const connecte = !!user;

  const boutonConnexion = connecte ? (
    <Link href={accueilPour(user?.role)} className={buttonVariants({ variant: "outline", size: "sm" })}>
      Mon espace
    </Link>
  ) : (
    <Link href="/connexion" className={buttonVariants({ variant: "outline", size: "sm" })}>
      Se connecter
    </Link>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* En-tête */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <Link href="/" aria-label="FOTTAL, accueil">
            <LogoMark />
          </Link>
          <nav aria-label="Sections de la page" className="ml-6 hidden items-center gap-6 text-sm md:flex">
            {LIENS.map((l) => (
              <a key={l.href} href={l.href} className="text-muted-foreground transition-colors hover:text-foreground">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Changer de thème"
            >
              <Sun className="hidden h-4 w-4 dark:block" />
              <Moon className="h-4 w-4 dark:hidden" />
            </button>
            <div className="hidden sm:block">{boutonConnexion}</div>
            <a href="#contact" className={cn(buttonVariants({ size: "sm" }), "hidden sm:inline-flex")}>
              Demander un accès
            </a>
            <button
              onClick={() => setMenu(!menu)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted md:hidden"
              aria-label={menu ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={menu}
            >
              {menu ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {menu && (
          <nav aria-label="Menu" className="border-t border-border px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {LIENS.map((l) => (
                <a key={l.href} href={l.href} onClick={() => setMenu(false)} className="rounded-md px-2 py-2 text-sm hover:bg-muted">
                  {l.label}
                </a>
              ))}
              <div className="mt-2 flex gap-2">
                {boutonConnexion}
                <a href="#contact" onClick={() => setMenu(false)} className={buttonVariants({ size: "sm" })}>
                  Demander un accès
                </a>
              </div>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Présentation */}
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
          <div className="space-y-6 animate-fade-in-up">
            <p className="inline-flex rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary">
              Pour les associations, tontines et caisses solidaires
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">
              La caisse de votre association, <span className="text-primary">simple et transparente</span>.
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Membres, réunions, cotisations, retards, aides maladie et décès : FOTTAL tient vos comptes à jour à chaque
              réunion, sur ordinateur comme sur téléphone.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a href="#contact" className={buttonVariants({ size: "xl" })}>
                Demander un accès
              </a>
              <a href="#fonctionnalites" className={buttonVariants({ variant: "outline", size: "xl" })}>
                Découvrir
              </a>
            </div>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Smartphone className="h-4 w-4" aria-hidden="true" />
              Rien à installer : tout se passe dans le navigateur.
            </p>
          </div>
          <ApercuBilan />
        </section>

        {/* Fonctionnalités */}
        <section id="fonctionnalites" className="scroll-mt-20 border-y border-border bg-muted/30">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <Titre surtitre="Fonctionnalités" titre="Tout ce qu'il faut pour gérer la caisse" />
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FONCTIONNALITES.map(({ icon: Icon, titre, texte }) => (
                <Card key={titre} className="p-5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-semibold">{titre}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{texte}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Comment ça marche */}
        <section id="comment" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16">
          <Titre surtitre="Comment ça marche" titre="Opérationnel en trois étapes" />
          <ol className="mt-10 grid gap-6 md:grid-cols-3">
            {ETAPES.map((e, i) => (
              <li key={e.titre} className="relative rounded-xl border border-border bg-card p-6 shadow-card">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold">{e.titre}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{e.texte}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Tarifs */}
        <section id="tarifs" className="scroll-mt-20 border-y border-border bg-muted/30">
          <div className="mx-auto max-w-6xl px-4 py-16">
            <Titre surtitre="Tarifs" titre="Une formule pour chaque association" />
            {tarifs.length === 0 ? (
              <Card className="mx-auto mt-10 max-w-xl p-8 text-center">
                <p className="text-lg font-semibold">Tarifs sur demande</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Parlez-nous de votre association : nous vous proposons la formule adaptée à votre nombre de membres.
                </p>
                <a href="#contact" className={cn(buttonVariants(), "mt-5")}>
                  Demander un devis
                </a>
              </Card>
            ) : (
              <div
                className={cn(
                  "mt-10 grid gap-6",
                  tarifs.length === 2 ? "md:grid-cols-2" : tarifs.length >= 3 ? "md:grid-cols-3" : "mx-auto max-w-md",
                )}
              >
                {tarifs.map((t) => (
                  <Card key={t.nom} className={cn("flex flex-col p-6", t.miseEnAvant && "border-2 border-primary shadow-dropdown")}>
                    {t.miseEnAvant && (
                      <span className="mb-3 w-fit rounded-full bg-primary px-2.5 py-0.5 text-2xs font-semibold text-primary-foreground">
                        Recommandée
                      </span>
                    )}
                    <h3 className="text-lg font-semibold">{t.nom}</h3>
                    {t.description && <p className="mt-1 text-sm text-muted-foreground">{t.description}</p>}
                    <p className="mt-4">
                      <span className="text-3xl font-extrabold">{t.prix}</span>
                      {t.periode && <span className="text-sm text-muted-foreground"> {t.periode}</span>}
                    </p>
                    <ul className="mt-5 flex-1 space-y-2 text-sm">
                      {t.inclus.map((x) => (
                        <li key={x} className="flex gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                          {x}
                        </li>
                      ))}
                    </ul>
                    <a href="#contact" className={cn(buttonVariants({ variant: t.miseEnAvant ? "default" : "outline" }), "mt-6")}>
                      Choisir cette formule
                    </a>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Questions fréquentes */}
        <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-4 py-16">
          <Titre surtitre="Questions" titre="Questions fréquentes" />
          <div className="mt-8 space-y-3">
            {faq.map((q) => (
              <details key={q.question} className="group rounded-xl border border-border bg-card px-5 py-4 shadow-card">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                  {q.question}
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{q.reponse}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Demande d'accès */}
        <section id="contact" className="scroll-mt-20 border-t border-border bg-muted/30">
          <div className="mx-auto max-w-3xl px-4 py-16">
            <Titre surtitre="Demander un accès" titre="Ouvrez l'espace de votre association" />
            <p className="mx-auto mt-3 max-w-xl text-center text-muted-foreground">
              Laissez-nous vos coordonnées : nous vous rappelons pour créer votre espace et répondre à vos questions.
            </p>
            <Card className="mt-8 p-6">
              <DemandeAcces />
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>&copy; {new Date().getFullYear()} FOTTAL · La caisse des associations</span>
          <div className="flex flex-col gap-2 sm:items-end">
            <Link href={connecte ? accueilPour(user?.role) : "/connexion"} className="hover:text-foreground">
              {connecte ? "Mon espace" : "Se connecter"}
            </Link>
            <BrandCredit />
          </div>
        </div>
      </footer>
    </div>
  );
}

function Titre({ surtitre, titre }: { surtitre: string; titre: string }) {
  return (
    <div className="text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">{surtitre}</p>
      <h2 className="mt-2 text-3xl font-bold tracking-tight">{titre}</h2>
    </div>
  );
}

// Illustration : aperçu du bilan d'une réunion tel qu'il apparaît dans l'application (exemple fictif)
function ApercuBilan() {
  const lignes = [
    { nom: "Aïssatou", statut: "Réglée", ok: true },
    { nom: "Mamadou", statut: "Réglée", ok: true },
    { nom: "Fatoumata", statut: "15 € / 30 €", ok: false },
  ];
  return (
    <div aria-hidden="true" className="relative animate-fade-in">
      <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-primary/15 to-[#7dc142]/15 blur-2xl" />
      <Card className="overflow-hidden shadow-modal">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <p className="text-sm font-semibold">Réunion du 14 mars</p>
            <p className="text-xs text-muted-foreground">Exemple · 12 membres attendus</p>
          </div>
          <span className="rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success">10 / 12 réglées</span>
        </div>
        <ul className="divide-y divide-border">
          {lignes.map((l) => (
            <li key={l.nom} className="flex items-center justify-between px-5 py-3 text-sm">
              <span className="font-medium">{l.nom}</span>
              <span
                className={cn(
                  "rounded-md px-2 py-1 text-xs font-medium",
                  l.ok ? "bg-success/10 text-success" : "bg-warning/10 text-warning",
                )}
              >
                {l.statut}
              </span>
            </li>
          ))}
        </ul>
        <div className="space-y-1.5 border-t border-border bg-muted/40 px-5 py-4 text-sm">
          <p className="flex justify-between">
            <span className="text-muted-foreground">Cotisations encaissées</span>
            <span className="font-medium tabular-nums">345 €</span>
          </p>
          <p className="flex justify-between">
            <span className="text-muted-foreground">Aide maladie</span>
            <span className="font-medium tabular-nums text-destructive">− 100 €</span>
          </p>
          <p className="flex justify-between border-t border-border pt-1.5 font-semibold">
            <span>Restant confié à 2 personnes</span>
            <span className="tabular-nums">245 €</span>
          </p>
        </div>
      </Card>
    </div>
  );
}
