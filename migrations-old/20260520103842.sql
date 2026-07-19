-- Modify "hwid" table
ALTER TABLE "public"."hwid" ADD COLUMN "changed_at" bigint NULL, ADD COLUMN "last" boolean NOT NULL DEFAULT true;
-- Rename a constraint from "licences_pkey" to "licence15_pkey"
ALTER TABLE "public"."licence15" RENAME CONSTRAINT "licences_pkey" TO "licence15_pkey";
