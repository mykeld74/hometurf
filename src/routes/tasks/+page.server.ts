import {
	completeTask,
	getHistory,
	getOpenTasks,
	getSenders,
	getStats
} from '#lib/server/chores.ts';
import { db } from '#lib/server/db/index.ts';
import { idField, requireMember } from '#lib/server/guard.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, depends }) => {
	depends('app:board');
	const { canAssign, crewId, role, user } = await requireMember(locals);
	const [open, history, stats] = await Promise.all([
		getOpenTasks(db, crewId, user.id),
		getHistory(db, crewId, user.id),
		getStats(db, crewId, user.id)
	]);
	return {
		canAssign,
		open,
		history,
		stats,
		senders: await getSenders(db, open),
		isBoss: role === 'boss',
		name: user.name,
		userId: user.id
	};
};

export const actions: Actions = {
	complete: async ({ locals, request }) => {
		const { crewId, user } = await requireMember(locals);
		return { passed: await completeTask(db, crewId, await idField(request), user.id) };
	}
};
