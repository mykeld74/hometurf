import { fail, redirect } from '@sveltejs/kit';
import { createHousehold, getMembership, joinHousehold } from '#lib/server/chores.ts';
import { db } from '#lib/server/db/index.ts';
import { field } from '#lib/server/guard.ts';
import type { Actions, PageServerLoad } from './$types';

async function requireNewUser(locals: App.Locals, code = '') {
	if (!locals.user) redirect(303, code ? `/login?code=${encodeURIComponent(code)}` : '/login');
	if (await getMembership(db, locals.user.id)) redirect(303, '/');
	return locals.user;
}

export const load: PageServerLoad = async ({ locals, url }) => {
	const code = url.searchParams.get('code') ?? '';
	const user = await requireNewUser(locals, code);
	return { code, name: user.name };
};

export const actions: Actions = {
	create: async ({ locals, request }) => {
		const user = await requireNewUser(locals);
		const name = field(await request.formData(), 'household', 40);
		if (!name) return fail(400, { message: 'Give your household a name.' });
		await createHousehold(db, user.id, name);
		redirect(303, '/household');
	},
	join: async ({ locals, request }) => {
		const user = await requireNewUser(locals);
		const code = field(await request.formData(), 'code', 8);
		if (!(await joinHousehold(db, user.id, code))) {
			return fail(400, { message: 'No household has that code. Check it and try again.' });
		}
		redirect(303, '/tasks');
	}
};
