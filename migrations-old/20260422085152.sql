-- Create "organisations" table
CREATE TABLE "public"."organisations" (
  "uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "name" text NOT NULL,
  "purchased_licence_count" bigint NULL,
  "licence_count_type" bigint NOT NULL DEFAULT 1,
  "status" bigint NOT NULL DEFAULT 1,
  PRIMARY KEY ("uuid"),
  CONSTRAINT "uni_organisations_name" UNIQUE ("name")
);
-- Create "users" table
CREATE TABLE "public"."users" (
  "uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "email" text NOT NULL,
  "name" text NULL,
  "surname" text NULL,
  "phone" text NULL,
  "position" text NULL,
  "organisation_uuid" text NULL,
  "password_hash" text NOT NULL,
  "role" bigint NOT NULL,
  "status" bigint NOT NULL DEFAULT 1,
  PRIMARY KEY ("uuid"),
  CONSTRAINT "uni_users_email" UNIQUE ("email"),
  CONSTRAINT "fk_users_organisation" FOREIGN KEY ("organisation_uuid") REFERENCES "public"."organisations" ("uuid") ON UPDATE NO ACTION ON DELETE RESTRICT
);
-- Create "licences" table
CREATE TABLE "public"."licences" (
  "uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "name" text NULL,
  "request_date" bigint NULL,
  "expiration_date" bigint NULL,
  "activation_date" bigint NULL,
  "licence_data" bytea NULL,
  "signed_by_uuid" text NULL,
  "organisation_uuid" text NULL,
  "status" bigint NULL,
  PRIMARY KEY ("uuid"),
  CONSTRAINT "fk_licences_organisation" FOREIGN KEY ("organisation_uuid") REFERENCES "public"."organisations" ("uuid") ON UPDATE NO ACTION ON DELETE RESTRICT,
  CONSTRAINT "fk_licences_signed_by" FOREIGN KEY ("signed_by_uuid") REFERENCES "public"."users" ("uuid") ON UPDATE NO ACTION ON DELETE SET NULL
);
-- Create "descriptions" table
CREATE TABLE "public"."descriptions" (
  "uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "message" text NULL,
  "timestamp" bigint NULL,
  "user_email" text NULL,
  "licence_uuid" text NULL,
  PRIMARY KEY ("uuid"),
  CONSTRAINT "fk_licences_description" FOREIGN KEY ("licence_uuid") REFERENCES "public"."licences" ("uuid") ON UPDATE NO ACTION ON DELETE NO ACTION
);
-- Create "hwid" table
CREATE TABLE "public"."hwid" (
  "uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "host_name" text NULL,
  "cores_count" bigint NOT NULL,
  "host_count" bigint NOT NULL,
  "hwid" text NOT NULL,
  "status" bigint NOT NULL DEFAULT 1,
  "licence_uuid" text NULL,
  PRIMARY KEY ("uuid"),
  CONSTRAINT "fk_licences_hw_ids" FOREIGN KEY ("licence_uuid") REFERENCES "public"."licences" ("uuid") ON UPDATE NO ACTION ON DELETE NO ACTION
);
-- Create "user_to_sub_organisations" table
CREATE TABLE "public"."user_to_sub_organisations" (
  "user_uuid" text NOT NULL DEFAULT gen_random_uuid(),
  "organisation_uuid" text NOT NULL DEFAULT gen_random_uuid(),
  PRIMARY KEY ("user_uuid", "organisation_uuid"),
  CONSTRAINT "fk_user_to_sub_organisations_organisation" FOREIGN KEY ("organisation_uuid") REFERENCES "public"."organisations" ("uuid") ON UPDATE NO ACTION ON DELETE CASCADE,
  CONSTRAINT "fk_user_to_sub_organisations_user" FOREIGN KEY ("user_uuid") REFERENCES "public"."users" ("uuid") ON UPDATE NO ACTION ON DELETE CASCADE
);

INSERT INTO public."organisations" (uuid, name, purchased_licence_count, licence_count_type, status) OVERRIDING SYSTEM VALUE VALUES ('00000000-0000-0000-0000-000000000000', 'Пангео Горизонт', 9999, 1, 1) ON CONFLICT DO NOTHING;
INSERT INTO public."users" (uuid, email, name, surname, password_hash, organisation_uuid, role, status) OVERRIDING SYSTEM VALUE VALUES ('00000000-0000-0000-0000-000000000000', 'root', 'John', 'Doe', '$2a$12$d8SrSjxyHcAd2IVxq1X8d.TBXW8o0EWmXInn2O4zfEFQYJ4cJ1mr.', '00000000-0000-0000-0000-000000000000', 1, 1) ON CONFLICT DO NOTHING;