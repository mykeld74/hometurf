import type { Recurrence } from './game';

/** Wall-clock reading of an instant in a time zone, expressed as if it were UTC. */
function wallClock(instant: Date, timeZone: string) {
	const parts = Object.fromEntries(
		new Intl.DateTimeFormat('en-US', {
			timeZone,
			hourCycle: 'h23',
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
			hour: '2-digit',
			minute: '2-digit'
		})
			.formatToParts(instant)
			.map((part) => [part.type, Number(part.value)])
	);
	return new Date(Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute));
}

/** The instant at which clocks in `timeZone` show the given wall-clock time. */
function fromWallClock(wall: Date, timeZone: string) {
	const offset = (at: number) => wallClock(new Date(at), timeZone).getTime() - at;
	const guess = wall.getTime() - offset(wall.getTime());
	return new Date(wall.getTime() - offset(guess));
}

export function isTimeZone(value: string) {
	try {
		new Intl.DateTimeFormat('en-US', { timeZone: value });
		return value !== '';
	} catch {
		return false;
	}
}

/** Reads the values of a date input and a time input. No time means the end of that day. */
export function parseDue(date: string, time: string, timeZone: string) {
	const clock = time || '23:59';
	if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(clock)) return;
	const wall = new Date(`${date}T${clock}:00Z`);
	// Rejects dates such as 31 February, which `Date` would roll into March.
	if (Number.isNaN(wall.getTime()) || !wall.toISOString().startsWith(date)) return;
	return fromWallClock(wall, timeZone);
}

export function nextDue(
	due: Date,
	recurrence: Exclude<Recurrence, 'none'>,
	timeZone: string,
	anchorDay: number
) {
	const wall = wallClock(due, timeZone);
	if (recurrence === 'monthly') {
		const month = wall.getUTCMonth() + 1;
		const last = new Date(Date.UTC(wall.getUTCFullYear(), month + 1, 0)).getUTCDate();
		wall.setUTCFullYear(wall.getUTCFullYear(), month, Math.min(anchorDay, last));
	} else {
		wall.setUTCDate(wall.getUTCDate() + (recurrence === 'daily' ? 1 : 7));
	}
	return fromWallClock(wall, timeZone);
}

export const formatDue = (due: Date, timeZone: string) =>
	new Intl.DateTimeFormat('en-US', {
		timeZone,
		weekday: 'short',
		month: 'short',
		day: 'numeric',
		hour: 'numeric',
		minute: '2-digit'
	}).format(due);
