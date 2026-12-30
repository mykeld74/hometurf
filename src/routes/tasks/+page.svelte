<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import Avatar from '#lib/components/Avatar.svelte';
	import Nav from '#lib/components/Nav.svelte';
	import RequestCard from '#lib/components/RequestCard.svelte';
	import XpBar from '#lib/components/XpBar.svelte';
	import { formatDue } from '#lib/dates.ts';
	import { KIND_LABELS, RECURRENCE_LABELS } from '#lib/game.ts';
	import { pollBoard } from '#lib/poll.ts';
	import { play } from '#lib/sound.ts';
	import type { PageProps, SubmitFunction } from './$types';

	type Task = PageProps['data']['open'][number];
	type Banner = {
		tune: 'new' | 'passed' | 'level' | 'failed';
		heading: string;
		lines: string[];
		cards?: Task[];
	};

	let { data }: PageProps = $props();
	let banners = $state<Banner[]>([]);
	let selectedId = $state<number>();
	// Looked up by id, so the pop-up closes itself once the request is no longer open.
	const selected = $derived(data.open.find((task) => task.id === selectedId));
	const banner = $derived(banners[0]);

	function show(next: Banner) {
		banners.push(next);
		if (banners.length === 1) play(next.tune);
	}

	function dismiss() {
		banners.shift();
		if (banners[0]) play(banners[0].tune);
	}

	const senderOf = (task: Task) =>
		data.senders.find((person) => person.userId === task.createdById);

	/** Grows the pop-up from small to full size, or with `reverse`, shrinks it away. */
	function zoom(dialog: HTMLDialogElement, direction: 'normal' | 'reverse') {
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const timing: KeyframeAnimationOptions = {
			duration: still ? 0 : 250,
			easing: 'ease-out',
			direction,
			// Stays small until the dialog is actually closed, so it does not flash back.
			fill: direction === 'reverse' ? 'forwards' : 'none'
		};
		dialog.animate([{ opacity: 0 }, { opacity: 1 }], { ...timing, pseudoElement: '::backdrop' });
		return dialog.animate(
			[
				{ scale: 0.2, opacity: 0 },
				{ scale: 1, opacity: 1 }
			],
			timing
		).finished;
	}

	let closing: Promise<void> | undefined;

	/** Every way of closing goes through here, so each one gets the animation. */
	function closeModal(dialog: HTMLDialogElement) {
		closing ??= zoom(dialog, 'reverse')
			.catch(() => {})
			.then(() => {
				dialog.close();
				selectedId = undefined;
				closing = undefined;
			});
		return closing;
	}

	/** Returns the items this device has not announced yet, and remembers them. */
	function unseen<T>(kind: string, items: T[], order: (item: T) => number) {
		const key = `seen-${kind}-${data.userId}`;
		const seen = Number(localStorage.getItem(key) ?? 0);
		const fresh = items.filter((item) => order(item) > seen);
		if (fresh.length) localStorage.setItem(key, String(Math.max(...fresh.map(order))));
		return fresh;
	}

	/** Covers what arrived or was missed, including while the app was closed. */
	function announce() {
		const missed = unseen(
			'failed',
			data.history.filter((task) => task.status === 'failed'),
			(task) => task.id
		);
		if (missed.length) {
			show({
				tune: 'failed',
				heading:
					missed.length > 1
						? `${missed.length} requests failed`
						: `${KIND_LABELS[missed[0].kind]} failed`,
				lines: missed.map((task) => `${task.title}: −${task.penalty}`)
			});
		}
		const fresh = unseen('tasks', data.open, (task) => task.id);
		if (fresh.length) {
			show({
				tune: 'new',
				heading:
					fresh.length > 1
						? `${fresh.length} new requests`
						: `New ${KIND_LABELS[fresh[0].kind].toLowerCase()}`,
				lines: [],
				cards: fresh.slice(0, 3)
			});
		}
	}

	/** Late, or due within a day. Set after mount so server and browser render alike. */
	let now = $state(0);
	const urgency = (due: Date) => {
		if (!now) return '';
		if (due.getTime() < now) return 'Overdue';
		return due.getTime() - now < 86_400_000 ? 'Due soon' : '';
	};

	onMount(() => {
		now = Date.now();
		announce();
		return pollBoard(() => {
			now = Date.now();
			announce();
		});
	});

	const complete: SubmitFunction = ({ formElement }) => {
		const dialog = formElement.closest('dialog');
		return async ({ result, update }) => {
			// Before the refresh, which would remove the pop-up without animating it.
			if (dialog?.open) await closeModal(dialog);
			await update();
			if (result.type !== 'success' || !result.data?.passed) return;
			const { kind, title, points, reward, levelUp, level, rank } = result.data.passed;
			show({
				tune: 'passed',
				heading: `${KIND_LABELS[kind]} complete`,
				lines: [title, `+${points} points`, ...(reward ? [`Reward: ${reward}`] : [])]
			});
			if (levelUp) show({ tune: 'level', heading: 'Level up', lines: [`Level ${level}`, rank] });
		};
	};
</script>

<main class="hud">
	<Nav canAssign={data.canAssign} />
	<header>
		<XpBar stats={data.stats} />
	</header>

	<section class="objectives" aria-label="Open requests">
		<h2>{data.name}’s list</h2>
		<ol>
			{#each data.open as task (task.id)}
				{const sender = $derived(senderOf(task))}
				<li>
					<button
						type="button"
						class="item"
						aria-haspopup="dialog"
						onclick={() => (selectedId = task.id)}
					>
						{#if sender}<Avatar name={sender.name} image={sender.image} />{/if}
						<span class="name">
							{task.title}
							<span class={['meta', { urgent: task.timeSensitive }]}>
								{KIND_LABELS[task.kind]}
								{#if task.dueAt}
									· {task.timeSensitive ? '⏱ ' : ''}{urgency(task.dueAt) || 'Due'}
									{formatDue(task.dueAt, task.timezone)}
								{/if}
							</span>
						</span>
						<span class="points">{task.points} pts</span>
					</button>
				</li>
			{:else}
				<li class="empty">Nothing to do. Lie low… for now.</li>
			{/each}
		</ol>
	</section>

	{#if data.history.length}
		<details class="log">
			<summary>History ({data.history.length})</summary>
			<ul>
				{#each data.history as task (task.id)}
					<li>
						{#if task.status === 'done'}✓ {task.title} <small>+{task.points}</small>
						{:else if task.status === 'failed'}✗ {task.title} <small>−{task.penalty}</small>
						{:else}{task.title} <small>excused</small>{/if}
					</li>
				{/each}
			</ul>
		</details>
	{/if}
</main>

{#if selected}
	<!-- A click on the dialog itself, not its contents, is a click on the backdrop. Esc also closes. -->
	<dialog
		aria-label={selected.title}
		{@attach (dialog: HTMLDialogElement) => {
			dialog.showModal();
			void zoom(dialog, 'normal');
			// Not the complete button, where a stray Enter would finish the request.
			dialog.querySelector<HTMLButtonElement>('button.quiet')?.focus();
		}}
		onclose={() => (selectedId = undefined)}
		oncancel={(event) => {
			// Esc would otherwise close it at once.
			event.preventDefault();
			void closeModal(event.currentTarget);
		}}
		onclick={(event) => {
			if (event.target === event.currentTarget) void closeModal(event.currentTarget);
		}}
	>
		<RequestCard task={selected} sender={senderOf(selected)}>
			<span class="facts">
				<span class="meta">
					{KIND_LABELS[selected.kind]} · {selected.points} pts · lose {selected.penalty} if failed
				</span>
				{#if selected.dueAt}
					<span class={['meta', { urgent: selected.timeSensitive }]}>
						{selected.timeSensitive ? '⏱ Time sensitive · ' : ''}{urgency(selected.dueAt) || 'Due'}
						· {formatDue(selected.dueAt, selected.timezone)}
					</span>
				{/if}
				{#if selected.recurrence !== 'none'}
					<span class="meta">{RECURRENCE_LABELS[selected.recurrence]}</span>
				{/if}
				{#if selected.reward}<span class="meta reward">Bonus: {selected.reward}</span>{/if}
			</span>
			<div class="actions">
				<form method="post" action="?/complete" {@attach enhance(complete)}>
					<input type="hidden" name="id" value={selected.id} />
					<button>{KIND_LABELS[selected.kind]} complete</button>
				</form>
				<button
					type="button"
					class="quiet"
					onclick={(event) => closeModal(event.currentTarget.closest('dialog')!)}
				>
					Close
				</button>
			</div>
		</RequestCard>
	</dialog>
{/if}

{#if banner}
	<button type="button" class="banner" onclick={dismiss}>
		<span class="display heading {banner.tune}">{banner.heading}</span>
		{#each banner.cards ?? [] as task (task.id)}
			<span class="preview"><RequestCard {task} sender={senderOf(task)} /></span>
		{/each}
		{#each banner.lines as line, i (i)}
			<span class="line">{line}</span>
		{/each}
		<small>Tap to continue</small>
	</button>
{/if}

<style>
	.hud {
		min-height: 100dvh;
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		padding: max(clamp(1rem, 4vw, 3rem), env(safe-area-inset-top))
			max(clamp(1rem, 4vw, 3rem), env(safe-area-inset-right))
			max(clamp(1rem, 4vw, 3rem), env(safe-area-inset-bottom))
			max(clamp(1rem, 4vw, 3rem), env(safe-area-inset-left));
	}
	header {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: flex-start;
		gap: 1rem;
	}
	.objectives {
		width: min(34rem, 100%);
		margin-top: auto;
		text-shadow: 0 1px 3px #000;
	}
	ol,
	ul {
		list-style: none;
		margin: 0.75rem 0 0;
		padding: 0;
	}
	ol > li {
		margin-bottom: 0.75rem;
		animation: slide 0.35s ease-out;
	}
	.meta {
		display: block;
		font-size: 1rem;
		color: var(--cyan);
	}
	.urgent {
		color: var(--pink);
	}
	.reward {
		color: var(--green);
	}
	.item {
		display: flex;
		width: 100%;
		align-items: center;
		gap: 0.75rem;
		background: var(--panel);
		border-left: 4px solid var(--pink);
		color: #fff;
		text-align: left;
		font-size: 1.5rem;
		font-style: normal;
		padding: 0.6rem 0.9rem;
	}
	.item :global(.avatar) {
		border-radius: 50%;
	}
	.name {
		flex: 1;
		overflow-wrap: anywhere;
	}
	.name .meta {
		text-transform: none;
		font-weight: 500;
	}
	.points {
		color: var(--gold);
		font-size: 1.1rem;
		white-space: nowrap;
	}
	dialog {
		width: min(34rem, calc(100% - 2rem));
		max-height: calc(100dvh - 2rem);
		padding: 0;
		border: 0;
		background: none;
		border-radius: 1.25rem;
		color: #fff;
	}
	dialog::backdrop {
		background: rgb(10 4 22 / 0.75);
	}
	.facts {
		display: block;
		margin-top: 0.9rem;
		padding-top: 0.6rem;
		border-top: 1px solid rgb(255 255 255 / 0.15);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-top: 0.75rem;
	}
	.preview {
		width: min(34rem, calc(100% - 2rem));
		text-align: left;
	}
	.empty {
		padding: 1rem;
	}
	.log {
		width: min(34rem, 100%);
		background: var(--panel);
		padding: 0.6rem 0.9rem;
	}
	.log li {
		opacity: 0.75;
	}
	.banner {
		position: fixed;
		inset: 0;
		z-index: 10;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		width: 100%;
		background: rgb(10 4 22 / 0.86);
		color: #fff;
		font-style: normal;
		animation: fade 0.25s ease-out;
	}
	.heading {
		font-size: clamp(3.5rem, 15vw, 9rem);
		color: var(--cyan);
		text-shadow: 4px 4px 0 var(--pink);
		animation: slam 0.45s cubic-bezier(0.2, 1.6, 0.4, 1);
	}
	.heading.passed {
		color: var(--gold);
	}
	.heading.failed {
		color: #ff9d9d;
	}
	.heading.level {
		color: var(--green);
	}
	.line {
		font-size: 1.8rem;
		overflow-wrap: anywhere;
	}
	small {
		opacity: 0.7;
	}
	@keyframes slide {
		from {
			translate: -2rem 0;
			opacity: 0;
		}
	}
	@keyframes fade {
		from {
			opacity: 0;
		}
	}
	@keyframes slam {
		from {
			scale: 2.2;
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		* {
			animation: none !important;
		}
	}
</style>
