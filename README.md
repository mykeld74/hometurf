# Home Turf: Chore Wars

Household chores as a game. A boss creates tasks, assigns them to people and sets their point
values. Finishing a task earns points; missing one loses them. Points add up to levels.

- **Households**: one boss or more, any number of members, joined by invite link or code.
- **Tasks**: points, penalty, optional due date, repeat daily, weekly or monthly.
- **Time sensitive**: fails by itself once the deadline passes. Other late tasks show as overdue
  until they are finished or a boss marks them failed.
- **Scores**: everyone's points, level and recent results.

## Run it locally

```sh
pnpm install
pnpm dev
```

`.env` holds the database connection. Use `DATABASE_URL="pglite:.data/db"` for a throwaway local
database in the `.data` folder; with a Neon URL, `pnpm dev` reads and writes that Neon database.

1. Create an account at http://localhost:5173 and create a household.
2. Open the invite link in a private window, create the second account and join.

## Put it online (Netlify + Neon)

1. Link the folder to a Neon project (`neon link`), which writes the connection strings to `.env`.
2. Create the tables: `pnpm db:migrate`
3. In Netlify, set `DATABASE_URL`, `BETTER_AUTH_SECRET` (`openssl rand -base64 32`) and
   `ORIGIN` (the site's address, such as `https://your-site.netlify.app`).
4. Deploy. On a phone, use **Add to Home Screen** to open it like an app.

## Tuning

Level thresholds and rank names are in `src/lib/game.ts`.
