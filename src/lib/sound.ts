/** Short original jingles made with the Web Audio API, so there are no audio files. */
const TUNES = {
	new: [440, 660],
	failed: [330, 262, 196],
	passed: [392, 523, 659, 784],
	level: [523, 659, 784, 1047, 784, 1047]
};

let context: AudioContext | undefined;

export function play(tune: keyof typeof TUNES) {
	context ??= new AudioContext();
	// Stays silent until the player has tapped the page once; browsers require it.
	void context.resume();
	TUNES[tune].forEach((frequency, i) => {
		const start = context!.currentTime + i * 0.12;
		const oscillator = context!.createOscillator();
		const gain = context!.createGain();
		oscillator.type = 'triangle';
		oscillator.frequency.value = frequency;
		gain.gain.setValueAtTime(0.15, start);
		gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
		oscillator.connect(gain).connect(context!.destination);
		oscillator.start(start);
		oscillator.stop(start + 0.3);
	});
}
