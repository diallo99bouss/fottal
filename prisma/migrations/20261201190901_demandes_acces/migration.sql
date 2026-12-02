-- CreateTable
CREATE TABLE "demandes_acces" (
    "id" SERIAL NOT NULL,
    "association_nom" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "email" TEXT,
    "ville" TEXT,
    "nombre_membres" INTEGER,
    "message" TEXT,
    "statut" TEXT NOT NULL DEFAULT 'nouvelle',
    "cree_le" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "demandes_acces_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_demandes_statut" ON "demandes_acces"("statut", "cree_le");

-- Contraintes CHECK (non gérées par le schéma Prisma)
ALTER TABLE "demandes_acces" ADD CONSTRAINT "demandes_acces_statut_check" CHECK ("statut" IN ('nouvelle', 'traitee'));
ALTER TABLE "demandes_acces" ADD CONSTRAINT "demandes_acces_membres_check" CHECK ("nombre_membres" IS NULL OR "nombre_membres" >= 0);
