CREATE TYPE "public"."review_status" AS ENUM('pending', 'approved', 'rejected', 'signed_on_chain');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('regular', 'verifier');--> statement-breakpoint
CREATE TABLE "active_votings" (
	"agreement_id" text PRIMARY KEY NOT NULL,
	"asset_id" text NOT NULL,
	"asset_owner" text NOT NULL,
	"proposed_recipient" text NOT NULL,
	"reason" text NOT NULL,
	"voting_end" timestamp NOT NULL,
	"min_voters" integer NOT NULL,
	"approval_count" integer DEFAULT 0 NOT NULL,
	"rejection_count" integer DEFAULT 0 NOT NULL,
	"total_votes" integer DEFAULT 0 NOT NULL,
	"eligible_voters" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"synced_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "api_keys" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"key" text NOT NULL,
	"expires_at" timestamp NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"last_used_at" timestamp,
	CONSTRAINT "api_keys_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "kyc_attestations" (
	"wallet" text NOT NULL,
	"provider" integer NOT NULL,
	"status_hash" text NOT NULL,
	"verified_at" timestamp NOT NULL,
	"expires_at" timestamp NOT NULL,
	"is_valid" boolean DEFAULT true NOT NULL,
	"synced_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "kyc_attestations_wallet_provider_pk" PRIMARY KEY("wallet","provider")
);
--> statement-breakpoint
CREATE TABLE "users_cache" (
	"wallet" text PRIMARY KEY NOT NULL,
	"name" text,
	"name_hash" text,
	"role" "role" DEFAULT 'regular' NOT NULL,
	"synced_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "verification_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"asset_id" text NOT NULL,
	"requester_wallet" text NOT NULL,
	"verifier_wallet" text NOT NULL,
	"status" "review_status" DEFAULT 'pending' NOT NULL,
	"notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
