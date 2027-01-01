CREATE TABLE IF NOT EXISTS "public"."lease_portfolios" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"name_key" text NOT NULL,
	"entity_name" text NOT NULL,
	"currency" text NOT NULL,
	CONSTRAINT "portfolio_owner_name" UNIQUE("user_id","name_key")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "public"."portfolio_leases" (
	"id" serial PRIMARY KEY NOT NULL,
	"portfolio_id" integer NOT NULL,
	"reference_key" text NOT NULL,
	"mode" text NOT NULL,
	"archived" boolean DEFAULT false NOT NULL,
	CONSTRAINT "portfolio_reference" UNIQUE("portfolio_id","reference_key"),
	CONSTRAINT "portfolio_leases_portfolio_id_lease_portfolios_id_fk" FOREIGN KEY ("portfolio_id") REFERENCES "public"."lease_portfolios"("id") ON DELETE no action ON UPDATE no action
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "public"."lease_versions" (
	"lease_id" integer NOT NULL,
	"version" integer NOT NULL,
	"inputs" jsonb NOT NULL,
	"note" text NOT NULL,
	"restored_from" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lease_versions_lease_id_version_pk" PRIMARY KEY("lease_id","version"),
	CONSTRAINT "lease_versions_lease_id_portfolio_leases_id_fk" FOREIGN KEY ("lease_id") REFERENCES "public"."portfolio_leases"("id") ON DELETE cascade ON UPDATE no action
);
