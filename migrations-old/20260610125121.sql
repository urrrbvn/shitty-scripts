-- Modify "hwid" table
ALTER TABLE "public"."hwid" ADD COLUMN "spectator" boolean NOT NULL DEFAULT false;
