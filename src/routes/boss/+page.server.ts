import { fail } from '@sveltejs/kit';
import { parseDue, isTimeZone } from '#lib/dates.ts';
import { isKind, isRecurrence, MAX_POINTS } from '#lib/game.ts';
import {
	addTask,
	completeTask,
	deleteTask,
	excuseTask,
	failTask,
	getHistory,
	getOpenTasks,
	listMembers,
	reopenTask
} from '#lib/server/chores.ts';
import { db } from '#lib/server/db/index.ts';
import { field, idField, requireAssigner, requireMember } from '#lib/server/guard.ts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, depends }) => {
	depends('app:board');
	const { crewId, isBoss, user } = await requireAssigner(locals);
	const [members, open, history] = await Promise.all([
		listMembers(db, crewId),
		getOpenTasks(db, crewId),
		isBoss ? getHistory(db, crewId) : []
	]);
	if (isBoss) return { isBoss, members, open, history };
	// Members send to other people, and see only what they sent.
	return {
		isBoss,
		members: members.filter((person) => person.userId !== user.id),
		open: open.filter((task) => task.createdById === user.id),
		history
	};
};

const wholeNumber = (value: string, min: number) => {
	const n = Number(value);
	return value !== '' && Number.isInteger(n) && n >= min && n <= MAX_POINTS ? n : undefined;
};

export const actions: Actions = {
	add: async ({ locals, request }) => {
		const { crewId, isBoss, user } = await requireAssigner(locals);
		const data = await request.formData();
		const bad = (message: string) => fail(400, { message });

		const title = field(data, 'title', 80);
		if (!title) return bad('Give it a name.');
		const kind = field(data, 'kind');
		if (!isKind(kind)) return bad('Pick a task, errand or challenge.');
		const points = wholeNumber(field(data, 'points'), 1);
		if (points === undefined) return bad(`Points must be from 1 to ${MAX_POINTS}.`);
		const penalty = wholeNumber(field(data, 'penalty') || String(points), 0);
		if (penalty === undefined) return bad(`The penalty must be from 0 to ${MAX_POINTS}.`);

		const recurrence = field(data, 'recurrence');
		if (!isRecurrence(recurrence)) return bad('Pick how often it repeats.');
		const timeSensitive = data.has('timeSensitive');
		const zone = field(data, 'timezone', 64);
		const timezone = isTimeZone(zone) ? zone : 'UTC';

		const date = field(data, 'dueDate');
		const time = field(data, 'dueTime');
		const dueAt = date ? parseDue(date, time, timezone) : undefined;
		if ((date || time) && !dueAt) return bad('Enter a valid due date.');
		if (!dueAt && (timeSensitive || recurrence !== 'none')) {
			return bad('Time-sensitive and repeating tasks need a due date.');
		}
		if (dueAt && dueAt < new Date()) return bad('That due date has already passed.');

		const assigneeId = field(data, 'assigneeId');
		// Otherwise a member could invent points and hand them to themselves.
		if (!isBoss && assigneeId === user.id) return bad('Pick someone other than yourself.');

		const added = await addTask(db, crewId, {
			kind,
			createdById: user.id,
			title,
			points,
			penalty,
			timeSensitive,
			recurrence,
			timezone,
			assigneeId,
			details: field(data, 'details', 500),
			reward: field(data, 'reward', 80),
			dueAt: dueAt ?? null,
			anchorDay: date ? Number(date.slice(8)) : null
		});
		if (!added) return bad('Pick someone in your household.');
		return { added: title };
	},
	done: async ({ locals, request }) => {
		const { crewId } = await requireMember(locals, 'boss');
		await completeTask(db, crewId, await idField(request));
	},
	failed: async ({ locals, request }) => {
		const { crewId } = await requireMember(locals, 'boss');
		await failTask(db, crewId, await idField(request));
	},
	reopen: async ({ locals, request }) => {
		const { crewId } = await requireMember(locals, 'boss');
		await reopenTask(db, crewId, await idField(request));
	},
	excuse: async ({ locals, request }) => {
		const { crewId } = await requireMember(locals, 'boss');
		await excuseTask(db, crewId, await idField(request));
	},
	remove: async ({ locals, request }) => {
		const { crewId } = await requireMember(locals, 'boss');
		await deleteTask(db, crewId, await idField(request));
	}
};
