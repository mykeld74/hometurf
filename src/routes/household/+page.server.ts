import { fail } from '@sveltejs/kit';
import { isAvatar } from '#lib/game.ts';
import {
	canRename,
	listMembers,
	removeMember,
	renameHousehold,
	setAvatar,
	setMembersCanAssign,
	setRole
} from '#lib/server/chores.ts';
import { db } from '#lib/server/db/index.ts';
import { field, requireMember } from '#lib/server/guard.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, depends, url }) => {
	depends('app:board');
	const { membersCanAssign, canAssign, crewId, role, code, household, user } =
		await requireMember(locals);
	return {
		canAssign,
		membersCanAssign,
		isBoss: role === 'boss',
		canRename: await canRename(db, user.id),
		userId: user.id,
		household,
		code,
		inviteLink: `${url.origin}/setup?code=${code}`,
		members: await listMembers(db, crewId)
	};
};

const LAST_BOSS = 'A household needs at least one boss.';

export const actions: Actions = {
	assigning: async ({ locals, request }) => {
		const { crewId } = await requireMember(locals, 'boss');
		await setMembersCanAssign(db, crewId, (await request.formData()).has('membersCanAssign'));
	},
	avatar: async ({ locals, request }) => {
		const { user } = await requireMember(locals);
		// Not `field`, which would cut a long value short.
		const value = (await request.formData()).get('avatar');
		if (value === '') return void (await setAvatar(db, user.id, null));
		if (typeof value !== 'string' || !isAvatar(value)) {
			return fail(400, { message: 'That picture could not be used.' });
		}
		await setAvatar(db, user.id, value);
	},
	rename: async ({ locals, request }) => {
		const { user } = await requireMember(locals);
		const name = field(await request.formData(), 'name', 40);
		if (!(await renameHousehold(db, user.id, name))) {
			return fail(400, { renameError: 'The household name could not be changed.' });
		}
	},
	role: async ({ locals, request }) => {
		const { crewId } = await requireMember(locals, 'boss');
		const data = await request.formData();
		const role = field(data, 'role') === 'boss' ? 'boss' : 'player';
		if (!(await setRole(db, crewId, field(data, 'userId'), role))) {
			return fail(400, { message: LAST_BOSS });
		}
	},
	remove: async ({ locals, request }) => {
		const { crewId } = await requireMember(locals, 'boss');
		const data = await request.formData();
		if (!(await removeMember(db, crewId, field(data, 'userId')))) {
			return fail(400, { message: LAST_BOSS });
		}
	}
};
