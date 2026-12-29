-- Requests made before the sender was recorded were sent by a boss of the household.
UPDATE "mission" SET "created_by_id" = (
	SELECT "user_id" FROM "member"
	WHERE "member"."crew_id" = "mission"."crew_id" AND "role" = 'boss'
	ORDER BY "user_id" LIMIT 1
)
WHERE "created_by_id" IS NULL;
