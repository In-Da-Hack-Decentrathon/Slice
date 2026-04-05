CREATE TABLE "account_wallets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"account_id" uuid NOT NULL,
	"wallet_address" text NOT NULL,
	"wallet_type" "wallet_type" NOT NULL,
	"encrypted_secret_key" text,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "account_wallets_wallet_address_unique" UNIQUE("wallet_address")
);
--> statement-breakpoint
ALTER TABLE "account_wallets" ADD CONSTRAINT "account_wallets_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."accounts"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
-- Backfill: copy existing account wallets into the new table
INSERT INTO account_wallets (account_id, wallet_address, wallet_type, encrypted_secret_key, is_primary)
SELECT id, wallet_address, wallet_type, encrypted_secret_key, true
FROM accounts;