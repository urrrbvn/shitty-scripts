-- Create "licence_vdis" table
CREATE TABLE "public"."licence_vdis" (
  "uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "name" text NULL,
  "hwids" text[] NULL,
  "request_date" bigint NULL,
  "expiration_date" bigint NULL,
  "activation_date" bigint NULL,
  "activation_code" text NULL,
  "limit" bigint NULL,
  "type" text NULL,
  "signed_by_uuid" text NULL,
  "version" bigint NULL DEFAULT 1,
  "organisation_uuid" text NULL,
  "status" bigint NULL,
  PRIMARY KEY ("uuid"),
  CONSTRAINT "fk_licence_vdis_organisation" FOREIGN KEY ("organisation_uuid") REFERENCES "public"."organisations" ("uuid") ON UPDATE NO ACTION ON DELETE RESTRICT,
  CONSTRAINT "fk_licence_vdis_signed_by" FOREIGN KEY ("signed_by_uuid") REFERENCES "public"."users" ("uuid") ON UPDATE NO ACTION ON DELETE SET NULL
);
