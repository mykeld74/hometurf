import { pgTable, serial, integer, text, timestamp, boolean, index } from 'drizzle-orm/pg-core';
import { user } from './auth.schema';
import { KINDS, RECURRENCES } from '../../game';

// The table names `crew` and `mission` predate the app's current wording (household, task).

/** A household. */
export const crew = pgTable('crew', {
	id: serial('id').primaryKey(),
	code: text('code').notNull().unique(),
	name: text('name').notNull().default('My household'),
	/** Who set the household up, and so may rename it. */
	createdById: text('created_by_id').references(() => user.id, { onDelete: 'set null' }),
	/** Whether bosses appear on the scores screen, for everyone. */
	showBoss: boolean('show_boss').notNull().default(true),
	/** Whether ordinary members may send requests to others. */
	membersCanAssign: boolean('members_can_assign').notNull().default(false),
	createdAt: timestamp('created_at').defaultNow().notNull()
});

export const member = pgTable(
	'member',
	{
		userId: text('user_id')
			.primaryKey()
			.references(() => user.id, { onDelete: 'cascade' }),
		crewId: integer('crew_id')
			.notNull()
			.references(() => crew.id, { onDelete: 'cascade' }),
		/** `player` is an ordinary member. */
		role: text('role', { enum: ['boss', 'player'] }).notNull()
	},
	(t) => [index('member_crew').on(t.crewId)]
);

export const mission = pgTable(
	'mission',
	{
		id: serial('id').primaryKey(),
		crewId: integer('crew_id')
			.notNull()
			.references(() => crew.id, { onDelete: 'cascade' }),
		assigneeId: text('assignee_id').references(() => user.id, { onDelete: 'set null' }),
		/** Who sent the request. */
		createdById: text('created_by_id').references(() => user.id, { onDelete: 'set null' }),
		kind: text('kind', { enum: KINDS }).notNull().default('task'),
		title: text('title').notNull(),
		details: text('details').notNull().default(''),
		reward: text('reward').notNull().default(''),
		points: integer('xp').notNull(),
		penalty: integer('penalty').notNull().default(0),
		dueAt: timestamp('due_at', { withTimezone: true }),
		timeSensitive: boolean('time_sensitive').notNull().default(false),
		recurrence: text('recurrence', { enum: RECURRENCES }).notNull().default('none'),
		/** IANA zone the due date was entered in, so repeats keep the same wall-clock time. */
		timezone: text('timezone').notNull().default('UTC'),
		/** Day of the month a monthly task aims for, so February does not shift it for good. */
		anchorDay: integer('anchor_day'),
		status: text('status', { enum: ['open', 'done', 'failed', 'excused'] })
			.notNull()
			.default('open'),
		/** The next occurrence of a repeating task, once this one is resolved. */
		nextId: integer('next_id'),
		createdAt: timestamp('created_at').defaultNow().notNull(),
		resolvedAt: timestamp('completed_at')
	},
	(t) => [index('mission_crew').on(t.crewId)]
);

export * from './auth.schema';
