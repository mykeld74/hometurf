import { invalidate } from '$app/navigation';

/** Reloads the board every few seconds while the screen is visible. */
export function pollBoard(after: () => void = () => {}) {
	const refresh = async () => {
		if (document.visibilityState !== 'visible') return;
		await invalidate('app:board');
		after();
	};
	const timer = setInterval(() => void refresh(), 8000);
	const wake = () => void refresh();
	document.addEventListener('visibilitychange', wake);
	return () => {
		clearInterval(timer);
		document.removeEventListener('visibilitychange', wake);
	};
}
