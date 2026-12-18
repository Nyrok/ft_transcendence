CREATE TABLE "imported_games" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"opponent" text NOT NULL,
	"color" text NOT NULL,
	"cadence" text NOT NULL,
	"result" text NOT NULL,
	"reason" text NOT NULL,
	"moves" text DEFAULT '' NOT NULL,
	"delta" integer DEFAULT 0 NOT NULL,
	"tags" text DEFAULT '' NOT NULL,
	"played_at" timestamp DEFAULT (now() at time zone 'utc') NOT NULL,
	"created_at" timestamp DEFAULT (now() at time zone 'utc') NOT NULL,
	CONSTRAINT "imported_games_color" CHECK ("imported_games"."color" in ('w', 'b')),
	CONSTRAINT "imported_games_result" CHECK ("imported_games"."result" in ('win', 'loss', 'draw'))
);
--> statement-breakpoint
ALTER TABLE "imported_games" ADD CONSTRAINT "imported_games_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "imported_games_user" ON "imported_games" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "imported_games_played_at" ON "imported_games" USING btree ("played_at");