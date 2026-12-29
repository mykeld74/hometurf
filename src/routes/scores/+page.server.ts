import { getScores, setShowBoss } from '#lib/server/chores.ts';
import { db } from '#lib/server/db/index.ts';
import { requireMember } from '#lib/server/guard.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, depends }) => {
	depends('app:board');
	const { canAssign, crewId, role, household, showBoss, user } = await requireMember(locals);
	return {
		canAssign,
		isBoss: role === 'boss',
		household,
		showBoss,
		userId: user.id,
		scores: await getScores(db, crewId)
	};
};

export const actions: Actions = {
	showBoss: async ({ locals, request }) => {
		const { crewId } = await requireMember(locals, 'boss');
		await setShowBoss(db, crewId, (await request.formData()).has('showBoss'));
	}
};
