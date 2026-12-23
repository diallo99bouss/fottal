"use client";

import { Button } from "@/components/ui/button";
import { errMsg } from "@/lib/api";
import { FileDown, FileSpreadsheet } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

// Boutons « PDF » et « Excel » (l'un ou l'autre peut être omis)
export function BoutonsExport({
  onPdf,
  onCsv,
  disabled,
}: {
  onPdf?: () => Promise<void> | void;
  onCsv?: () => void;
  disabled?: boolean;
}) {
  const [pdfEnCours, setPdfEnCours] = useState(false);

  async function pdf() {
    if (!onPdf) return;
    setPdfEnCours(true);
    try {
      await onPdf();
    } catch (ex) {
      toast.error("Export PDF impossible : " + errMsg(ex));
    } finally {
      setPdfEnCours(false);
    }
  }

  return (
    <>
      {onPdf && (
        <Button variant="outline" onClick={pdf} isLoading={pdfEnCours} disabled={disabled} title="Télécharger en PDF">
          {!pdfEnCours && <FileDown className="h-4 w-4" />}
          PDF
        </Button>
      )}
      {onCsv && (
        <Button variant="outline" onClick={onCsv} disabled={disabled} title="Télécharger pour Excel (CSV)">
          <FileSpreadsheet className="h-4 w-4" />
          Excel
        </Button>
      )}
    </>
  );
}
