export const RECURRENCES = ['none', 'daily', 'weekly', 'monthly'] as const;

export type Recurrence = (typeof RECURRENCES)[number];

export const isRecurrence = (value: string): value is Recurrence =>
	(RECURRENCES as readonly string[]).includes(value);

export const RECURRENCE_LABELS: Record<Recurrence, string> = {
	none: 'Does not repeat',
	daily: 'Every day',
	weekly: 'Every week',
	monthly: 'Every month'
};

/** What the boss calls a request. */
export const KINDS = ['task', 'errand', 'challenge'] as const;

export type Kind = (typeof KINDS)[number];

export const isKind = (value: string): value is Kind =>
	(KINDS as readonly string[]).includes(value);

export const KIND_LABELS: Record<Kind, string> = {
	task: 'Task',
	errand: 'Errand',
	challenge: 'Challenge'
};

/** Avatars are shrunk in the browser to a small JPEG and stored with the account. */
export const AVATAR_PIXELS = 160;
export const MAX_AVATAR_LENGTH = 60_000;

export const isAvatar = (value: string) =>
	value.length <= MAX_AVATAR_LENGTH && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);

export const MAX_POINTS = 10_000;

export const RANKS = [
	'Fresh Meat',
	'Rising Rival',
	'Street Contender',
	'Turf Scrapper',
	'Block Boss',
	'The Enforcer',
	'Warlord',
	'Kingpin',
	'Legend',
	'Untouchable'
];

/** Points needed to go from `level` to the next one. */
const pointsForLevel = (level: number) => 400 + (level - 1) * 200;

/** A score can go below zero; levels start counting from zero. */
export function progress(score: number) {
	let level = 1;
	let into = Math.max(0, score);
	while (into >= pointsForLevel(level)) {
		into -= pointsForLevel(level);
		level++;
	}
	return {
		score,
		level,
		into,
		needed: pointsForLevel(level),
		rank: RANKS[Math.min(level, RANKS.length) - 1]
	};
}

export type Progress = ReturnType<typeof progress>;
