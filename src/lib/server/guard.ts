import { error, redirect } from '@sveltejs/kit';
import { getMembership, settle, type Role } from './chores';
import { db } from './db';

export async function requireMember(locals: App.Locals, role?: Role) {
	if (!locals.user) redirect(303, '/login');
	const membership = await getMembership(db, locals.user.id);
	if (!membership) redirect(303, '/setup');
	if (role && membership.role !== role) error(403, 'Only a boss can do that.');
	// Deadlines are applied before anything is shown or changed.
	await settle(db, membership.crewId);
	const canAssign = membership.role === 'boss' || membership.membersCanAssign;
	return { ...membership, canAssign, user: locals.user };
}

/** Bosses can always send requests; members only if a boss has allowed it. */
export async function requireAssigner(locals: App.Locals) {
	const membership = await requireMember(locals);
	const isBoss = membership.role === 'boss';
	// A redirect, so a screen left open moves on quietly when the setting is turned off.
	if (!isBoss && !membership.membersCanAssign) redirect(303, '/tasks');
	return { ...membership, isBoss };
}

export const field = (data: FormData, name: string, max = 200) => {
	const value = data.get(name);
	return typeof value === 'string' ? value.trim().slice(0, max) : '';
};

export const idField = async (request: Request) =>
	Number(field(await request.formData(), 'id')) | 0;
