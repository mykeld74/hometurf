import { dev } from '$app/env';
import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import * as schema from './schema';
import { DATABASE_URL } from '$app/env/private';

if (!DATABASE_URL) throw new Error('DATABASE_URL is not set');

export type Db = ReturnType<typeof drizzle<typeof schema>>;

const cache = globalThis as typeof globalThis & { localDb?: Promise<Db> };

/** Local development only: a Postgres that lives in a folder, no account needed. */
async function localDb(dir: string): Promise<Db> {
	const { mkdirSync } = await import('node:fs');
	mkdirSync(dir, { recursive: true });
	const { PGlite } = await import('@electric-sql/pglite');
	const { drizzle } = await import('drizzle-orm/pglite');
	const { migrate } = await import('drizzle-orm/pglite/migrator');
	const local = drizzle(new PGlite(dir), { schema });
	await migrate(local, { migrationsFolder: 'drizzle' });
	return local as unknown as Db;
}

export const db: Db =
	dev && DATABASE_URL.startsWith('pglite:')
		? await (cache.localDb ??= localDb(DATABASE_URL.slice('pglite:'.length)))
		: drizzle(neon(DATABASE_URL), { schema });
