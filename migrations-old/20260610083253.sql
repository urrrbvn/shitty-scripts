-- Modify "hwid" table
ALTER TABLE "public"."hwid" ALTER COLUMN "status" SET DEFAULT 0, ADD COLUMN "activated_at" bigint NULL;
