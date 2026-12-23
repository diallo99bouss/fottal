-- AlterTable
ALTER TABLE "cotisations" ADD COLUMN     "commentaire" TEXT,
ALTER COLUMN "reunion_id" DROP NOT NULL;
