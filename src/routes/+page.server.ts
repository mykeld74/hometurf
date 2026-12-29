import { redirect } from '@sveltejs/kit';
import { requireMember } from '#lib/server/guard.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
	await requireMember(locals);
	redirect(303, '/tasks');
};
