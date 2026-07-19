--Rename "licences" table to "licence15"
ALTER TABLE "public"."licences" RENAME TO "licence15";
--Rename constraint
ALTER TABLE "public"."licence15" RENAME CONSTRAINT "fk_licences_organisation" TO "fk_licence15_organisation";
--Rename constraint
ALTER TABLE "public"."licence15" RENAME CONSTRAINT "fk_licences_signed_by" TO "fk_licence15_signed_by";
--Rename constraint
ALTER TABLE "public"."descriptions" RENAME CONSTRAINT "fk_licences_description" TO "fk_licence15_description";
--Rename constraint
ALTER TABLE "public"."hwid" RENAME CONSTRAINT "fk_licences_hw_ids" TO "fk_licence15_hw_ids";
-- Create "licence20" table
CREATE TABLE "public"."licence20" (
  "uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "name" text NULL,
  "hwid" text NULL,
  "request_date" bigint NULL,
  "expiration_date" bigint NULL,
  "activation_date" bigint NULL,
  "activation_code" text NULL,
  "signed_by_uuid" text NULL,
  "organisation_uuid" text NULL,
  "status" bigint NULL,
  PRIMARY KEY ("uuid"),
  CONSTRAINT "fk_licence20_organisation" FOREIGN KEY ("organisation_uuid") REFERENCES "public"."organisations" ("uuid") ON UPDATE NO ACTION ON DELETE RESTRICT,
  CONSTRAINT "fk_licence20_signed_by" FOREIGN KEY ("signed_by_uuid") REFERENCES "public"."users" ("uuid") ON UPDATE NO ACTION ON DELETE SET NULL
);