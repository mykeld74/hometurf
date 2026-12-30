ALTER TABLE "crew" ADD COLUMN "created_by_id" text;--> statement-breakpoint
ALTER TABLE "crew" ADD CONSTRAINT "crew_created_by_id_user_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
-- Households made before this column: take the longest-registered boss as the creator.
UPDATE "crew" SET "created_by_id" = (
	SELECT "member"."user_id" FROM "member"
	INNER JOIN "user" ON "user"."id" = "member"."user_id"
	WHERE "member"."crew_id" = "crew"."id" AND "member"."role" = 'boss'
	ORDER BY "user"."created_at" LIMIT 1
);
