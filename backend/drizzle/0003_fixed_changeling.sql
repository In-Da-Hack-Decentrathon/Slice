ALTER TYPE "public"."role" ADD VALUE 'appraiser';--> statement-breakpoint
ALTER TYPE "public"."role" ADD VALUE 'lawyer';--> statement-breakpoint
ALTER TYPE "public"."role" ADD VALUE 'notary';--> statement-breakpoint
ALTER TYPE "public"."role" ADD VALUE 'admin';--> statement-breakpoint
ALTER TABLE "accounts" ADD COLUMN "encrypted_secret_key" text;