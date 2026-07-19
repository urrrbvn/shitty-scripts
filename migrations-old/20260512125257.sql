-- Modify "descriptions" table
ALTER TABLE "public"."descriptions" ADD COLUMN "type" bigint NOT NULL DEFAULT 1;
-- Modify "licences" table
ALTER TABLE "public"."licences" ADD COLUMN "expire_type" bigint NULL;
