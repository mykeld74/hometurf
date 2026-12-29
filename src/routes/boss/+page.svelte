<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import Nav from '#lib/components/Nav.svelte';
	import { formatDue } from '#lib/dates.ts';
	import {
		KIND_LABELS,
		KINDS,
		MAX_POINTS,
		RECURRENCE_LABELS,
		RECURRENCES,
		type Kind
	} from '#lib/game.ts';
	import { pollBoard } from '#lib/poll.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let timezone = $state('UTC');
	let timeSensitive = $state(false);
	let recurrence = $state('none');
	let kind = $state<Kind>('task');
	const needsDate = $derived(timeSensitive || recurrence !== 'none');

	onMount(() => {
		timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
		return pollBoard();
	});

	const nameOf = (userId: string | null) =>
		data.members.find((person) => person.userId === userId)?.name ?? 'Former member';
</script>

<main class="page">
	<Nav canAssign />
	<h1>Assign</h1>

	<section class="panel">
		<h2>New request</h2>
		<form
			method="post"
			action="?/add"
			{@attach enhance(() => async ({ result, update }) => {
				await update();
				if (result.type === 'success') {
					timeSensitive = false;
					recurrence = 'none';
				}
			})}
		>
			<input type="hidden" name="timezone" value={timezone} />
			<label>
				Type
				<select name="kind" bind:value={kind}>
					{#each KINDS as value (value)}
						<option {value}>{KIND_LABELS[value]}</option>
					{/each}
				</select>
			</label>
			<label>
				Name
				<input name="title" maxlength="80" required placeholder="Take out the trash" />
			</label>
			<label>
				Who does it
				<select name="assigneeId">
					{#each data.members as person (person.userId)}
						<option value={person.userId}>{person.name}</option>
					{/each}
				</select>
			</label>
			<div class="pair">
				<label>
					Points
					<input type="number" name="points" min="1" max={MAX_POINTS} value="100" required />
				</label>
				<label>
					Lost if failed
					<input type="number" name="penalty" min="0" max={MAX_POINTS} placeholder="Same" />
				</label>
			</div>
			<div class="pair">
				<label>
					Due date
					<input type="date" name="dueDate" required={needsDate} />
				</label>
				<label>
					Due time
					<input type="time" name="dueTime" />
				</label>
			</div>
			<label class="check">
				<input type="checkbox" name="timeSensitive" bind:checked={timeSensitive} />
				Time sensitive: fails by itself at the deadline
			</label>
			<label>
				Repeats
				<select name="recurrence" bind:value={recurrence}>
					{#each RECURRENCES as value (value)}
						<option {value}>{RECURRENCE_LABELS[value]}</option>
					{/each}
				</select>
			</label>
			<label>
				Details (optional)
				<textarea name="details" maxlength="500" rows="2"></textarea>
			</label>
			<label>
				Bonus reward (optional)
				<input name="reward" maxlength="80" placeholder="Picks the takeout" />
			</label>
			{#if form?.message}<p class="error" role="alert">{form.message}</p>{/if}
			<button>Send {KIND_LABELS[kind].toLowerCase()}</button>
			{#if form?.added}<p role="status">Assigned: {form.added}</p>{/if}
		</form>
	</section>

	<section class="panel">
		<h2>{data.isBoss ? 'Open' : 'Sent by you'} ({data.open.length})</h2>
		{#each data.open as task (task.id)}
			<div class="row item">
				<span>
					{task.title}
					<small>
						{KIND_LABELS[task.kind]} · {nameOf(task.assigneeId)} · +{task.points} / −{task.penalty}
					</small>
					{#if task.dueAt}
						<small class="due">
							{task.timeSensitive ? '⏱ ' : ''}Due {formatDue(task.dueAt, task.timezone)}
						</small>
					{/if}
					{#if task.recurrence !== 'none'}
						<small class="due">{RECURRENCE_LABELS[task.recurrence]}</small>
					{/if}
				</span>
				{#if data.isBoss}
					<span class="row">
						{#each [['done', 'Done'], ['failed', 'Failed'], ['remove', 'Delete']] as [action, label] (action)}
							<form method="post" action="?/{action}" {@attach enhance()}>
								<input type="hidden" name="id" value={task.id} />
								<button class="quiet" aria-label="{label}: {task.title}">{label}</button>
							</form>
						{/each}
					</span>
				{/if}
			</div>
		{:else}
			<p>Nothing on the board.</p>
		{/each}
	</section>

	{#if data.history.length}
		<section class="panel">
			<h2>Recent results</h2>
			{#each data.history as task (task.id)}
				<div class="row item">
					<span>
						{task.title}
						<small>
							{nameOf(task.assigneeId)} ·
							{#if task.status === 'done'}+{task.points}
							{:else if task.status === 'failed'}failed, −{task.penalty}
							{:else}excused{/if}
						</small>
						{#if task.status === 'done' && task.reward}
							<small class="reward">Owed: {task.reward}</small>
						{/if}
					</span>
					{#if task.status !== 'excused'}
						<form
							method="post"
							action={task.status === 'done' ? '?/reopen' : '?/excuse'}
							{@attach enhance()}
						>
							<input type="hidden" name="id" value={task.id} />
							<button class="quiet">{task.status === 'done' ? 'Not done' : 'Excuse'}</button>
						</form>
					{/if}
				</div>
			{/each}
		</section>
	{/if}
</main>

<style>
	small {
		color: var(--gold);
	}
	.due,
	.reward {
		display: block;
		color: var(--cyan);
	}
	.reward {
		color: var(--green);
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
	}
	.check {
		grid-template-columns: auto 1fr;
		align-items: center;
		gap: 0.5rem;
	}
	.check input {
		width: 1.2rem;
		height: 1.2rem;
	}
</style>
