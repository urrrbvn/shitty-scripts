-- Modify "licence15" table
ALTER TABLE "public"."licence15" ADD COLUMN "changed_at" bigint NULL;
-- Create "licence15_histories" table
CREATE TABLE "public"."licence15_histories" (
  "uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "licence_uuid" text NULL,
  "name" text NULL,
  "request_date" bigint NULL,
  "expiration_date" bigint NULL,
  "activation_date" bigint NULL,
  "hw_ids" jsonb NULL,
  "description" text NULL,
  "status" bigint NULL,
  "expire_type" bigint NULL,
  "licence_count" bigint NULL,
  "signed_by_uuid" text NULL,
  "organisation_uuid" text NULL,
  "created_at" bigint NULL,
  PRIMARY KEY ("uuid")
);
-- Create index "idx_licence15_histories_licence_uuid" to table: "licence15_histories"
CREATE INDEX "idx_licence15_histories_licence_uuid" ON "public"."licence15_histories" ("licence_uuid");
