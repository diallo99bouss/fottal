"use client";

import { BoutonsExport } from "@/components/caisse/boutons-export";
import { ErrorBox } from "@/components/caisse/shared";
import { PageHeader } from "@/components/layout/page-header";
import { useAuth } from "@/components/providers/auth-provider";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Select } from "@/components/ui/select";
import { Skeleton, SkeletonTable } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { eur, fmtDate, TYPES_AIDE } from "@/lib/format";
import { csvRapportAnnuel, pdfRapportAnnuel } from "@/lib/rapports";
import { useApi } from "@/lib/use-api";
import type { RapportAnnuel } from "@/types";
import { AlertTriangle, FileBarChart, HandCoins, HandHeart, PiggyBank } from "lucide-react";
import { useState } from "react";

// Rapport financier annuel : synthèse à l'écran + export PDF / Excel (admin et agent)
export function RapportsView() {
  const { association } = useAuth();
  const [annee, setAnnee] = useState<string>("");
  const { data: rap, error } = useApi<RapportAnnuel>("/rapports/annuel" + (annee ? `?annee=${annee}` : ""));
  const t = rap?.totaux;
  const nom = association?.nom ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rapports"
        description={rap ? `Rapport financier ${rap.annee} · pour l'assemblée générale ou les membres` : "Chargement…"}
        actions={
          <>
            {rap && rap.annees.length > 0 && (
              <Select
                id="rapport-annee"
                aria-label="Année du rapport"
                containerClassName="w-32"
                value={String(rap.annee)}
                onChange={(e) => setAnnee(e.target.value)}
              >
                {rap.annees.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </Select>
            )}
            <BoutonsExport
              disabled={!rap || rap.totaux.reunions === 0}
              onPdf={() => rap && pdfRapportAnnuel(rap, nom)}
              onCsv={() => rap && csvRapportAnnuel(rap, nom)}
            />
          </>
        }
      />

      {error && <ErrorBox message={error} />}

      {!rap || !t ? (
        !error && (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-[104px]" />
              ))}
            </div>
            <SkeletonTable rows={4} />
          </>
        )
      ) : t.reunions === 0 ? (
        <EmptyState
          icon={<FileBarChart className="h-8 w-8" />}
          title={`Aucune réunion en ${rap.annee}`}
          description="Le rapport financier se remplit au fil des réunions de l'année."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Encaissé" value={eur(t.encaisse)} icon={PiggyBank} tone="success" hint={`${t.reunions} réunion${t.reunions > 1 ? "s" : ""}${t.hors_reunion > 0 ? ` · + ${eur(t.hors_reunion)} hors réunion` : ""}`} />
            <StatCard label="Aides versées" value={eur(t.aides)} icon={HandHeart} tone="warning" hint={`${rap.aides.length} aide${rap.aides.length > 1 ? "s" : ""}`} />
            <StatCard label="Restant confié" value={eur(t.confie)} icon={HandCoins} tone="primary" hint={`sur ${eur(t.restant)} de restant`} />
            <StatCard
              label="Encore dû"
              value={eur(t.reste_du_reunions)}
              icon={AlertTriangle}
              tone={t.reste_du_reunions > 0 ? "destructive" : "success"}
              hint="cotisations de l'année non réglées"
            />
          </div>

          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle>Réunions {rap.annee}</CardTitle>
              <CardDescription>
                {t.membres_actifs} membres actifs · {t.nouveaux_membres} nouveau{t.nouveaux_membres > 1 ? "x" : ""} dans l&apos;année ·
                reste dû aujourd&apos;hui, toutes années confondues : {eur(t.restant_du_aujourdhui)}
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <div className="overflow-x-auto">
                <table className="data-table w-full text-sm">
                  <thead className="border-y border-border bg-muted/50 text-left text-muted-foreground">
                    <tr>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Lieu</th>
                      <th className="px-5 py-3 text-right">Réglées</th>
                      <th className="px-5 py-3 text-right">Encaissé</th>
                      <th className="px-5 py-3 text-right">Aides</th>
                      <th className="px-5 py-3 text-right">Restant</th>
                      <th className="px-5 py-3">Confié à</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rap.reunions.map((r) => (
                      <tr key={r.id} className="border-b border-border hover:bg-muted/50">
                        <td className="whitespace-nowrap px-5 py-3 font-medium">{fmtDate(r.date)}</td>
                        <td className="px-5 py-3 text-muted-foreground">{r.lieu || "—"}</td>
                        <td className="px-5 py-3 text-right tabular-nums">
                          {r.payes}/{r.attendus}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right tabular-nums">{eur(r.encaisse)}</td>
                        <td className="whitespace-nowrap px-5 py-3 text-right tabular-nums text-destructive">
                          {r.total_aides > 0 ? `− ${eur(r.total_aides)}` : "—"}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-right font-medium tabular-nums">{eur(r.restant)}</td>
                        <td className="px-5 py-3 text-muted-foreground">{r.depositaires || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-border bg-muted/40 font-semibold">
                    <tr>
                      <td className="px-5 py-3" colSpan={3}>
                        Total
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-right tabular-nums">{eur(t.encaisse)}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-right tabular-nums">{eur(t.aides)}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-right tabular-nums">{eur(t.restant)}</td>
                      <td />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </CardContent>
          </Card>

          {rap.versements_hors_reunion.length > 0 && (
            <Card className="overflow-hidden">
              <CardHeader>
                <CardTitle>Versements hors réunion</CardTitle>
                <CardDescription>Comptés dans les soldes des membres, mais pas dans le bilan des réunions · total {eur(t.hors_reunion)}</CardDescription>
              </CardHeader>
              <CardContent className="px-0 pb-0">
                <ul className="divide-y divide-border border-t border-border">
                  {rap.versements_hors_reunion.map((v) => (
                    <li key={v.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                      <span className="w-28 shrink-0 text-muted-foreground">{fmtDate(v.paye_le)}</span>
                      <span className="min-w-0 flex-1 truncate font-medium">
                        {v.membre_nom}
                        {v.commentaire && <span className="font-normal text-muted-foreground"> · {v.commentaire}</span>}
                      </span>
                      <span className="font-semibold tabular-nums">{eur(v.montant)}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {rap.aides_par_type.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Aides par type</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                {rap.aides_par_type.map((a) => (
                  <div key={a.type} className="flex items-center gap-3 rounded-lg border border-border px-4 py-3">
                    <Badge variant="warning">{TYPES_AIDE[a.type]}</Badge>
                    <span className="text-sm text-muted-foreground">
                      {a.nombre} aide{a.nombre > 1 ? "s" : ""}
                    </span>
                    <span className="font-semibold tabular-nums">{eur(a.montant)}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
