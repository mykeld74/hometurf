import { describe, it, expect } from 'vitest';
import { nextDue, parseDue } from './dates';
import { progress, isAvatar, isRecurrence, RANKS } from './game';

describe('progress', () => {
	it('starts at level 1', () => {
		expect(progress(0)).toMatchObject({ level: 1, into: 0, needed: 400, rank: RANKS[0] });
	});

	it('levels up exactly on the threshold and carries the remainder', () => {
		expect(progress(399).level).toBe(1);
		expect(progress(400)).toMatchObject({ level: 2, into: 0, needed: 600 });
		expect(progress(1050)).toMatchObject({ level: 3, into: 50 });
	});

	it('keeps a negative score but never drops below level 1', () => {
		expect(progress(-250)).toMatchObject({ score: -250, level: 1, into: 0 });
	});

	it('keeps the top rank past the end of the list', () => {
		expect(progress(1_000_000).rank).toBe(RANKS.at(-1));
	});

	it('rejects made-up repeats', () => {
		expect(isRecurrence('weekly')).toBe(true);
		expect(isRecurrence('hourly')).toBe(false);
	});
});

describe('avatars', () => {
	it('accepts only a small JPEG data URL', () => {
		expect(isAvatar('data:image/jpeg;base64,/9j/4AAQ')).toBe(true);
		expect(isAvatar('https://example.test/a.jpg')).toBe(false);
		expect(isAvatar('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
		expect(isAvatar(`data:image/jpeg;base64,${'A'.repeat(70_000)}`)).toBe(false);
	});
});

describe('due dates', () => {
	const zone = 'America/New_York';

	it('reads a date in the given zone and defaults to the end of the day', () => {
		expect(parseDue('2027-01-05', '', zone)?.toISOString()).toBe('2027-01-06T04:59:00.000Z');
		expect(parseDue('2027-02-31', '', zone)).toBeUndefined();
		expect(parseDue('tomorrow', '', zone)).toBeUndefined();
	});

	it('keeps the clock time across a daylight saving change', () => {
		const before = parseDue('2027-03-13', '18:00', zone)!;
		expect(nextDue(before, 'daily', zone, 13)).toEqual(parseDue('2027-03-14', '18:00', zone));
		expect(nextDue(before, 'weekly', zone, 13)).toEqual(parseDue('2027-03-20', '18:00', zone));
	});

	it('returns a monthly task to its own day after a short month', () => {
		const jan = parseDue('2027-01-31', '09:00', zone)!;
		const feb = nextDue(jan, 'monthly', zone, 31);
		expect(feb).toEqual(parseDue('2027-02-28', '09:00', zone));
		expect(nextDue(feb, 'monthly', zone, 31)).toEqual(parseDue('2027-03-31', '09:00', zone));
	});
});
