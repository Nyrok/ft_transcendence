CREATE TABLE "ai_games" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"color" text NOT NULL,
	"cadence" text NOT NULL,
	"result" text NOT NULL,
	"reason" text NOT NULL,
	"moves" text NOT NULL,
	"ended_at" timestamp DEFAULT (now() at time zone 'utc') NOT NULL,
	CONSTRAINT "ai_games_color" CHECK ("ai_games"."color" in ('w', 'b')),
	CONSTRAINT "ai_games_result" CHECK ("ai_games"."result" in ('win', 'loss', 'draw'))
);
--> statement-breakpoint
ALTER TABLE "ai_games" ADD CONSTRAINT "ai_games_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ai_games_user" ON "ai_games" USING btree ("user_id");