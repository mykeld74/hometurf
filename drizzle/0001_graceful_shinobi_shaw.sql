DROP INDEX "member_crew_role";--> statement-breakpoint
ALTER TABLE "mission" ALTER COLUMN "difficulty" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "crew" ADD COLUMN "name" text DEFAULT 'My household' NOT NULL;--> statement-breakpoint
ALTER TABLE "mission" ADD COLUMN "assignee_id" text;--> statement-breakpoint
ALTER TABLE "mission" ADD COLUMN "penalty" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "mission" ADD COLUMN "due_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "mission" ADD COLUMN "time_sensitive" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "mission" ADD COLUMN "recurrence" text DEFAULT 'none' NOT NULL;--> statement-breakpoint
ALTER TABLE "mission" ADD COLUMN "timezone" text DEFAULT 'UTC' NOT NULL;--> statement-breakpoint
ALTER TABLE "mission" ADD COLUMN "anchor_day" integer;--> statement-breakpoint
ALTER TABLE "mission" ADD COLUMN "status" text DEFAULT 'open' NOT NULL;--> statement-breakpoint
ALTER TABLE "mission" ADD COLUMN "next_id" integer;--> statement-breakpoint
ALTER TABLE "mission" ADD CONSTRAINT "mission_assignee_id_user_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "member_crew" ON "member" USING btree ("crew_id");--> statement-breakpoint
-- Carry earlier missions over: they belonged to the crew's one player.
UPDATE "mission" SET
	"assignee_id" = (SELECT "user_id" FROM "member" WHERE "member"."crew_id" = "mission"."crew_id" AND "role" = 'player' LIMIT 1),
	"status" = CASE WHEN "completed_at" IS NULL THEN 'open' ELSE 'done' END,
	"penalty" = "xp";
