ALTER TABLE "mission" ADD COLUMN "created_by_id" text;--> statement-breakpoint
ALTER TABLE "mission" ADD COLUMN "kind" text DEFAULT 'task' NOT NULL;--> statement-breakpoint
ALTER TABLE "mission" ADD CONSTRAINT "mission_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;