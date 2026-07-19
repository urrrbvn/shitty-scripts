-- create "licence15_histories" table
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
-- create index "idx_licence15_histories_licence_uuid" to table: "licence15_histories"
CREATE INDEX "idx_licence15_histories_licence_uuid" ON "public"."licence15_histories" ("licence_uuid");
-- create "organisations" table
CREATE TABLE "public"."organisations" (
  "uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "external_id" bigint NOT NULL,
  "purchased_licence_count" bigint NULL,
  "licence_count_type" bigint NOT NULL DEFAULT 1,
  "status" bigint NOT NULL DEFAULT 1,
  "notation" text NULL,
  PRIMARY KEY ("uuid")
);
-- create index "idx_organisations_external_id" to table: "organisations"
CREATE UNIQUE INDEX "idx_organisations_external_id" ON "public"."organisations" ("external_id");
-- create "users" table
CREATE TABLE "public"."users" (
  "uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "external_id" bigint NOT NULL,
  "role" bigint NOT NULL,
  "status" bigint NOT NULL DEFAULT 1,
  PRIMARY KEY ("uuid")
);
-- create index "idx_users_external_id" to table: "users"
CREATE UNIQUE INDEX "idx_users_external_id" ON "public"."users" ("external_id");
-- create "licence15" table
CREATE TABLE "public"."licence15" (
  "uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "name" text NULL,
  "request_date" bigint NULL,
  "expiration_date" bigint NULL,
  "activation_date" bigint NULL,
  "licence_data" bytea NULL,
  "signed_by_uuid" text NULL,
  "organisation_uuid" text NULL,
  "status" bigint NULL,
  "expire_type" bigint NULL,
  "changed_at" bigint NULL,
  PRIMARY KEY ("uuid"),
  CONSTRAINT "fk_licence15_organisation" FOREIGN KEY ("organisation_uuid") REFERENCES "public"."organisations" ("uuid") ON UPDATE NO ACTION ON DELETE RESTRICT,
  CONSTRAINT "fk_licence15_signed_by" FOREIGN KEY ("signed_by_uuid") REFERENCES "public"."users" ("uuid") ON UPDATE NO ACTION ON DELETE SET NULL
);
-- create "descriptions" table
CREATE TABLE "public"."descriptions" (
  "uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "message" text NULL,
  "timestamp" bigint NULL,
  "user_email" text NULL,
  "type" bigint NOT NULL DEFAULT 1,
  "licence_uuid" text NULL,
  PRIMARY KEY ("uuid"),
  CONSTRAINT "fk_licence15_description" FOREIGN KEY ("licence_uuid") REFERENCES "public"."licence15" ("uuid") ON UPDATE NO ACTION ON DELETE NO ACTION
);
-- create "hwid" table
CREATE TABLE "public"."hwid" (
  "uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "host_name" text NULL,
  "cores_count" bigint NOT NULL,
  "host_count" bigint NOT NULL,
  "hwid" text NOT NULL,
  "status" bigint NOT NULL DEFAULT 0,
  "spectator" boolean NOT NULL DEFAULT false,
  "activated_at" bigint NULL,
  "changed_at" bigint NULL,
  "last" boolean NOT NULL DEFAULT true,
  "licence_uuid" text NULL,
  PRIMARY KEY ("uuid"),
  CONSTRAINT "fk_licence15_hw_ids" FOREIGN KEY ("licence_uuid") REFERENCES "public"."licence15" ("uuid") ON UPDATE NO ACTION ON DELETE NO ACTION
);
-- create "licence20" table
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
-- create "licence_vdis" table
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
