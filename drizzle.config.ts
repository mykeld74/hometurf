import { defineConfig } from 'drizzle-kit';

if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');

const local = process.env.DATABASE_URL.startsWith('pglite:');
// Migrations need Neon's direct connection; the app itself uses the pooled DATABASE_URL.
const url = local
	? process.env.DATABASE_URL
	: (process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL);

export default defineConfig({
	schema: './src/lib/server/db/schema.ts',
	dialect: 'postgresql',
	...(local ? { driver: 'pglite' as const } : {}),
	dbCredentials: { url: local ? url.slice('pglite:'.length) : url },
	verbose: true,
	strict: true
});
