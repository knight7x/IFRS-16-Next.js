CREATE TABLE "calculations" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" text,
	"entity_name" varchar(255),
	"calc_type" varchar(50) NOT NULL,
	"currency" varchar(100),
	"inputs" json NOT NULL,
	"results" json,
	"created_at" timestamp DEFAULT now() NOT NULL
);
