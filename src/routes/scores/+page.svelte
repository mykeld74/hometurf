<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import Avatar from '#lib/components/Avatar.svelte';
	import Nav from '#lib/components/Nav.svelte';
	import XpBar from '#lib/components/XpBar.svelte';
	import { RANKS } from '#lib/game.ts';
	import { pollBoard } from '#lib/poll.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	onMount(() => pollBoard());

	const shown = $derived(data.scores.filter((person) => data.showBoss || person.role !== 'boss'));
</script>

<main class="page">
	<Nav canAssign={data.canAssign} />
	<h1>Scores</h1>
	<p>{data.household}</p>

	{#if data.isBoss}
		<form
			method="post"
			action="?/showBoss"
			{@attach enhance(
				() =>
					({ update }) =>
						update({ reset: false })
			)}
		>
			<label class="toggle">
				<input
					type="checkbox"
					name="showBoss"
					checked={data.showBoss}
					onchange={(event) => event.currentTarget.form?.requestSubmit()}
				/>
				Show boss to everyone
			</label>
		</form>
	{/if}

	<ol aria-label="Leaderboard">
		{#each shown as person, i (person.userId)}
			<li class={['panel', { me: person.userId === data.userId }]}>
				<div class="row">
					<span class="who">
						<Avatar name={person.name} image={person.image} />
						<h2>{i + 1}. {person.name}</h2>
					</span>
					<strong class={['display', { negative: person.score < 0 }]}>{person.score} pts</strong>
				</div>
				<XpBar stats={person} />
				<small>{person.done} completed · {person.failed} failed</small>
			</li>
		{:else}
			<li class="panel">No members to show yet.</li>
		{/each}
	</ol>

	<details class="panel">
		<summary>All levels</summary>
		<ol class="levels">
			{#each RANKS as rank (rank)}
				<li>{rank}</li>
			{/each}
		</ol>
	</details>
</main>

<style>
	.toggle {
		grid-template-columns: auto 1fr;
		align-items: center;
		gap: 0.5rem;
		cursor: pointer;
	}
	.toggle input {
		width: 1.2rem;
		height: 1.2rem;
	}
	ol[aria-label] {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.75rem;
	}
	.who {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}
	.me {
		border-left-color: var(--gold);
	}
	strong {
		font-size: 2rem;
		color: var(--gold);
	}
	.negative {
		color: #ff9d9d;
	}
</style>
