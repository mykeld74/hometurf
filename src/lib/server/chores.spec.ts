import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import { beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import * as c from './chores';
import type { Db } from './db';
import * as schema from './db/schema';

let db: Db;
let crewId: number;

const hour = 3_600_000;
const task = (overrides: Partial<c.NewTask> = {}): c.NewTask => ({
	assigneeId: 'kid',
	createdById: 'boss',
	kind: 'task',
	title: 'Trash',
	details: '',
	reward: '',
	points: 500,
	penalty: 200,
	dueAt: null,
	timeSensitive: false,
	recurrence: 'none',
	timezone: 'UTC',
	anchorDay: null,
	...overrides
});
const open = () => c.getOpenTasks(db, crewId);
const score = async (userId = 'kid') => (await c.getStats(db, crewId, userId)).score;
const clearBoard = () => db.delete(schema.mission);

beforeAll(async () => {
	const local = drizzle(new PGlite(), { schema });
	await migrate(local, { migrationsFolder: 'drizzle' });
	db = local as unknown as Db;
	await db.insert(schema.user).values(
		['boss', 'kid', 'partner', 'stranger'].map((id) => ({
			id,
			name: id,
			email: `${id}@example.test`
		}))
	);
	await c.createHousehold(db, 'boss', 'Home');
	({ crewId } = await c.getMembership(db, 'boss'));
});

describe('households', () => {
	it('lets only the person who set it up rename it', async () => {
		await c.createHousehold(db, 'stranger', 'Cabin');
		expect(await c.renameHousehold(db, 'stranger', '  Lake house ')).toBe(true);
		expect((await c.getMembership(db, 'stranger')).household).toBe('Lake house');
		expect(await c.renameHousehold(db, 'stranger', '   ')).toBe(false);
		expect(await c.renameHousehold(db, 'kid', 'Mine now')).toBe(false);
		await db.delete(schema.member).where(eq(schema.member.userId, 'stranger'));
	});

	it('takes several members, each in one household', async () => {
		const { code } = await c.getMembership(db, 'boss');
		expect(await c.joinHousehold(db, 'kid', 'WRONGCOD')).toBe(false);
		expect(await c.joinHousehold(db, 'kid', ` ${code.toLowerCase()} `)).toBe(true);
		expect(await c.joinHousehold(db, 'partner', code)).toBe(true);
		expect(await c.joinHousehold(db, 'partner', code)).toBe(false);
		expect(await c.listMembers(db, crewId)).toHaveLength(3);
	});

	it('never loses its last boss', async () => {
		expect(await c.setRole(db, crewId, 'boss', 'player')).toBe(false);
		expect(await c.removeMember(db, crewId, 'boss')).toBe(false);
		expect(await c.setRole(db, crewId, 'partner', 'boss')).toBe(true);
		expect(await c.setRole(db, crewId, 'partner', 'player')).toBe(true);
	});

	it('shows the boss on scores until a boss turns that off', async () => {
		expect((await c.getMembership(db, 'kid')).showBoss).toBe(true);
		await c.setShowBoss(db, crewId, false);
		expect((await c.getMembership(db, 'kid')).showBoss).toBe(false);
		await c.setShowBoss(db, crewId, true);
	});

	it('keeps members from assigning until a boss allows it', async () => {
		expect((await c.getMembership(db, 'kid')).membersCanAssign).toBe(false);
		await c.setMembersCanAssign(db, crewId, true);
		expect((await c.getMembership(db, 'kid')).membersCanAssign).toBe(true);
		await c.setMembersCanAssign(db, crewId, false);
	});

	it('only assigns tasks to its own members', async () => {
		expect(await c.addTask(db, crewId, task({ assigneeId: 'stranger' }))).toBe(false);
	});
});

describe('points', () => {
	it('pays once, only to the assignee, and can be taken back', async () => {
		await clearBoard();
		await c.addTask(db, crewId, task());
		const [{ id }] = await open();
		expect(await c.completeTask(db, crewId, id, 'partner')).toBeUndefined();
		expect(await c.completeTask(db, crewId, id, 'kid')).toMatchObject({
			points: 500,
			levelUp: true
		});
		expect(await c.completeTask(db, crewId, id, 'kid')).toBeUndefined();
		expect(await score()).toBe(500);
		await c.reopenTask(db, crewId, id);
		expect(await score()).toBe(0);
	});

	it('takes points for a failure until it is excused', async () => {
		await clearBoard();
		await c.addTask(db, crewId, task());
		const [{ id }] = await open();
		await c.failTask(db, crewId, id);
		expect(await score()).toBe(-200);
		await c.deleteTask(db, crewId, id);
		expect(await score()).toBe(-200);
		await c.excuseTask(db, crewId, id);
		expect(await score()).toBe(0);
	});

	it('cannot be changed from another household', async () => {
		await clearBoard();
		await c.addTask(db, crewId, task());
		const [{ id }] = await open();
		await c.createHousehold(db, 'stranger', 'Elsewhere');
		const theirs = (await c.getMembership(db, 'stranger')).crewId;
		expect(await c.completeTask(db, theirs, id)).toBeUndefined();
		await c.failTask(db, theirs, id);
		await c.deleteTask(db, theirs, id);
		expect(await open()).toHaveLength(1);
	});
});

describe('deadlines and repeats', () => {
	it('fails only time-sensitive tasks once late', async () => {
		await clearBoard();
		const dueAt = new Date(Date.now() - hour);
		await c.addTask(db, crewId, task({ dueAt, title: 'Flexible' }));
		await c.addTask(db, crewId, task({ dueAt, title: 'Urgent', timeSensitive: true }));
		await c.settle(db, crewId);
		await c.settle(db, crewId);
		expect((await open()).map((t) => t.title)).toEqual(['Flexible']);
		expect(await score()).toBe(-200);
	});

	it('charges every missed repeat and leaves the next one open', async () => {
		await clearBoard();
		const dueAt = new Date(Date.now() - 49 * hour);
		await c.addTask(db, crewId, task({ dueAt, timeSensitive: true, recurrence: 'daily' }));
		await c.settle(db, crewId);
		expect(await score()).toBe(-600);
		const [next] = await open();
		expect(next.dueAt!.getTime()).toBeGreaterThan(Date.now());
	});

	it('queues one repeat on completion and withdraws it if sent back', async () => {
		await clearBoard();
		// Due dates come from a form, so they are whole minutes.
		const dueAt = new Date(Math.ceil(Date.now() / 60_000) * 60_000 + hour);
		await c.addTask(db, crewId, task({ dueAt, recurrence: 'weekly' }));
		const [{ id }] = await open();
		await c.completeTask(db, crewId, id, 'kid');
		const [next] = await open();
		expect(next).toMatchObject({ createdById: 'boss', kind: 'task' });
		expect(next.dueAt!.getTime()).toBe(dueAt.getTime() + 168 * hour);
		await c.reopenTask(db, crewId, id);
		expect((await open()).map((t) => t.id)).toEqual([id]);
		await c.completeTask(db, crewId, id, 'kid');
		expect(await open()).toHaveLength(1);
	});

	it('drops a removed member’s open tasks', async () => {
		expect(await c.removeMember(db, crewId, 'kid')).toBe(true);
		expect(await open()).toHaveLength(0);
	});
});
