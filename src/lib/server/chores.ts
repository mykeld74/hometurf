import { and, asc, count, desc, eq, inArray, lt, ne, sql } from 'drizzle-orm';
import { randomInt } from 'node:crypto';
import { nextDue } from '../dates';
import { progress, type Kind, type Recurrence } from '../game';
import type { Db } from './db';
import { crew, member, mission, user } from './db/schema';

export type Role = 'boss' | 'player';
export type Task = typeof mission.$inferSelect;

// No 0/O or 1/I, so the code survives being read out loud.
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const newCode = () =>
	Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');

export async function getMembership(db: Db, userId: string) {
	const [row] = await db
		.select({
			crewId: member.crewId,
			role: member.role,
			code: crew.code,
			household: crew.name,
			creatorId: crew.createdById,
			showBoss: crew.showBoss,
			membersCanAssign: crew.membersCanAssign
		})
		.from(member)
		.innerJoin(crew, eq(crew.id, member.crewId))
		.where(eq(member.userId, userId));
	return row;
}

export async function createHousehold(db: Db, userId: string, name: string) {
	const [created] = await db
		.insert(crew)
		.values({ code: newCode(), name, createdById: userId })
		.returning();
	await db.insert(member).values({ userId, crewId: created.id, role: 'boss' });
}

/**
 * Only whoever set the household up may rename it. If they have since left, any boss may.
 */
export async function canRename(db: Db, userId: string) {
	const membership = await getMembership(db, userId);
	if (!membership) return false;
	const { creatorId, crewId, role } = membership;
	if (creatorId === userId) return true;
	if (role !== 'boss') return false;
	if (!creatorId) return true;
	const [creator] = await db.select().from(member).where(isMember(crewId, creatorId));
	return !creator;
}

/** Returns false if this person may not rename it, or the name is empty. */
export async function renameHousehold(db: Db, userId: string, name: string) {
	const membership = await getMembership(db, userId);
	if (!name.trim() || !membership || !(await canRename(db, userId))) return false;
	await db.update(crew).set({ name: name.trim() }).where(eq(crew.id, membership.crewId));
	return true;
}

/** Returns false if the code is wrong or the person already belongs to a household. */
export async function joinHousehold(db: Db, userId: string, code: string) {
	const [found] = await db.select().from(crew).where(eq(crew.code, code.trim().toUpperCase()));
	if (!found) return false;
	const added = await db
		.insert(member)
		.values({ userId, crewId: found.id, role: 'player' })
		.onConflictDoNothing()
		.returning();
	return added.length > 0;
}

export async function setShowBoss(db: Db, crewId: number, showBoss: boolean) {
	await db.update(crew).set({ showBoss }).where(eq(crew.id, crewId));
}

export async function setMembersCanAssign(db: Db, crewId: number, membersCanAssign: boolean) {
	await db.update(crew).set({ membersCanAssign }).where(eq(crew.id, crewId));
}

export function listMembers(db: Db, crewId: number) {
	return db
		.select({ userId: member.userId, name: user.name, image: user.image, role: member.role })
		.from(member)
		.innerJoin(user, eq(user.id, member.userId))
		.where(eq(member.crewId, crewId))
		.orderBy(asc(user.name));
}

const isMember = (crewId: number, userId: string) =>
	and(eq(member.crewId, crewId), eq(member.userId, userId));

/** True if someone other than `userId` can still run the household. */
async function hasOtherBoss(db: Db, crewId: number, userId: string) {
	const [row] = await db
		.select({ n: count() })
		.from(member)
		.where(and(eq(member.crewId, crewId), eq(member.role, 'boss'), ne(member.userId, userId)));
	return row.n > 0;
}

export async function setRole(db: Db, crewId: number, userId: string, role: Role) {
	if (role !== 'boss' && !(await hasOtherBoss(db, crewId, userId))) return false;
	await db.update(member).set({ role }).where(isMember(crewId, userId));
	return true;
}

/** Their finished tasks stay on record; their open ones are deleted. */
export async function removeMember(db: Db, crewId: number, userId: string) {
	if (!(await hasOtherBoss(db, crewId, userId))) return false;
	await db
		.delete(mission)
		.where(
			and(eq(mission.crewId, crewId), eq(mission.assigneeId, userId), eq(mission.status, 'open'))
		);
	await db.delete(member).where(isMember(crewId, userId));
	return true;
}

export type NewTask = {
	createdById: string;
	kind: Kind;
	assigneeId: string;
	title: string;
	details: string;
	reward: string;
	points: number;
	penalty: number;
	dueAt: Date | null;
	timeSensitive: boolean;
	recurrence: Recurrence;
	timezone: string;
	anchorDay: number | null;
};

export async function setAvatar(db: Db, userId: string, image: string | null) {
	await db.update(user).set({ image, updatedAt: new Date() }).where(eq(user.id, userId));
}

/** Who sent these requests, including anyone who has since left the household. */
export async function getSenders(db: Db, tasks: Task[]) {
	const ids = [...new Set(tasks.flatMap((task) => task.createdById ?? []))];
	if (!ids.length) return [];
	return db
		.select({ userId: user.id, name: user.name, image: user.image })
		.from(user)
		.where(inArray(user.id, ids));
}

/** Returns false if the assignee is not in this household. */
export async function addTask(db: Db, crewId: number, input: NewTask) {
	const [assignee] = await db.select().from(member).where(isMember(crewId, input.assigneeId));
	if (!assignee) return false;
	await db.insert(mission).values({ ...input, crewId });
	return true;
}

/** Queues the next occurrence of a repeating task that has just been resolved. */
async function repeat(db: Db, task: Task) {
	if (task.recurrence === 'none' || !task.dueAt || task.nextId || !task.assigneeId) return;
	const [stillHere] = await db.select().from(member).where(isMember(task.crewId, task.assigneeId));
	if (!stillHere) return;
	const [next] = await db
		.insert(mission)
		.values({
			crewId: task.crewId,
			assigneeId: task.assigneeId,
			createdById: task.createdById,
			kind: task.kind,
			title: task.title,
			details: task.details,
			reward: task.reward,
			points: task.points,
			penalty: task.penalty,
			timeSensitive: task.timeSensitive,
			recurrence: task.recurrence,
			timezone: task.timezone,
			anchorDay: task.anchorDay,
			dueAt: nextDue(
				task.dueAt,
				task.recurrence,
				task.timezone,
				task.anchorDay ?? task.dueAt.getUTCDate()
			)
		})
		.returning();
	await db.update(mission).set({ nextId: next.id }).where(eq(mission.id, task.id));
}

const inCrew = (crewId: number, id: number) => and(eq(mission.crewId, crewId), eq(mission.id, id));

/** Only an open task can be resolved, so a double tap never pays out or charges twice. */
async function resolve(
	db: Db,
	crewId: number,
	id: number,
	status: 'done' | 'failed',
	at: Date,
	assigneeId?: string
) {
	const [task] = await db
		.update(mission)
		.set({ status, resolvedAt: at })
		.where(
			and(
				inCrew(crewId, id),
				eq(mission.status, 'open'),
				assigneeId ? eq(mission.assigneeId, assigneeId) : undefined
			)
		)
		.returning();
	if (task) await repeat(db, task);
	return task;
}

/**
 * Fails time-sensitive tasks whose deadline has passed. Runs whenever the household is looked at,
 * so no scheduled job is needed. Repeats that were also missed are failed in turn.
 */
export async function settle(db: Db, crewId: number, now = new Date()) {
	for (let round = 0; round < 400; round++) {
		const missed = await db
			.select({ id: mission.id, dueAt: mission.dueAt })
			.from(mission)
			.where(
				and(
					eq(mission.crewId, crewId),
					eq(mission.status, 'open'),
					eq(mission.timeSensitive, true),
					lt(mission.dueAt, now)
				)
			);
		if (!missed.length) return;
		for (const { id, dueAt } of missed) await resolve(db, crewId, id, 'failed', dueAt!);
	}
}

export const failTask = (db: Db, crewId: number, id: number) =>
	resolve(db, crewId, id, 'failed', new Date());

export async function getScores(db: Db, crewId: number) {
	const [members, totals] = await Promise.all([
		listMembers(db, crewId),
		db
			.select({
				userId: mission.assigneeId,
				score: sql<number>`coalesce(sum(case ${mission.status}
					when 'done' then ${mission.points}
					when 'failed' then -${mission.penalty}
					else 0 end), 0)`.mapWith(Number),
				done: sql<number>`count(*) filter (where ${mission.status} = 'done')`.mapWith(Number),
				failed: sql<number>`count(*) filter (where ${mission.status} = 'failed')`.mapWith(Number)
			})
			.from(mission)
			.where(eq(mission.crewId, crewId))
			.groupBy(mission.assigneeId)
	]);
	return members
		.map((person) => {
			const total = totals.find((row) => row.userId === person.userId);
			return {
				...person,
				done: total?.done ?? 0,
				failed: total?.failed ?? 0,
				...progress(total?.score ?? 0)
			};
		})
		.sort((a, b) => b.score - a.score);
}

export async function getStats(db: Db, crewId: number, userId: string) {
	const scores = await getScores(db, crewId);
	return scores.find((row) => row.userId === userId) ?? progress(0);
}

/** Only the person a task is assigned to can report it done, unless a boss passes no `userId`. */
export async function completeTask(db: Db, crewId: number, id: number, userId?: string) {
	const done = await resolve(db, crewId, id, 'done', new Date(), userId);
	if (!done?.assigneeId) return;
	const stats = await getStats(db, crewId, done.assigneeId);
	return {
		kind: done.kind,
		title: done.title,
		points: done.points,
		reward: done.reward,
		levelUp: progress(stats.score - done.points).level < stats.level,
		level: stats.level,
		rank: stats.rank
	};
}

/** Sends a finished task back, taking the points away and withdrawing its unstarted repeat. */
export async function reopenTask(db: Db, crewId: number, id: number) {
	const [task] = await db
		.update(mission)
		.set({ status: 'open', resolvedAt: null })
		.where(and(inCrew(crewId, id), eq(mission.status, 'done')))
		.returning();
	if (!task?.nextId) return;
	const removed = await db
		.delete(mission)
		.where(and(inCrew(crewId, task.nextId), eq(mission.status, 'open')))
		.returning();
	if (removed.length) await db.update(mission).set({ nextId: null }).where(inCrew(crewId, id));
}

/** Forgives a failure, returning the lost points. */
export async function excuseTask(db: Db, crewId: number, id: number) {
	await db
		.update(mission)
		.set({ status: 'excused' })
		.where(and(inCrew(crewId, id), eq(mission.status, 'failed')));
}

/** Deletes an open task, which also ends its repeats. Finished tasks are part of the score. */
export async function deleteTask(db: Db, crewId: number, id: number) {
	await db.delete(mission).where(and(inCrew(crewId, id), eq(mission.status, 'open')));
}

const forAssignee = (crewId: number, assigneeId?: string) =>
	and(eq(mission.crewId, crewId), assigneeId ? eq(mission.assigneeId, assigneeId) : undefined);

/** Soonest deadline first; tasks with no due date come last. */
export function getOpenTasks(db: Db, crewId: number, assigneeId?: string) {
	return db
		.select()
		.from(mission)
		.where(and(forAssignee(crewId, assigneeId), eq(mission.status, 'open')))
		.orderBy(sql`${mission.dueAt} asc nulls last`, desc(mission.id));
}

export function getHistory(db: Db, crewId: number, assigneeId?: string) {
	return db
		.select()
		.from(mission)
		.where(
			and(forAssignee(crewId, assigneeId), inArray(mission.status, ['done', 'failed', 'excused']))
		)
		.orderBy(desc(mission.resolvedAt), desc(mission.id))
		.limit(20);
}
