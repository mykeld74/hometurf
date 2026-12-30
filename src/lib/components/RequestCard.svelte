<!-- A request shown as an in-game style notification. Spans only, so it can sit inside a button. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Avatar from './Avatar.svelte';

	type Props = {
		task: { title: string; details: string; kind: string };
		sender?: { name: string; image?: string | null };
		children?: Snippet;
	};

	let { task, sender, children }: Props = $props();
</script>

<span class={['card', task.kind]}>
	<span class="head">
		{#if sender}<Avatar name={sender.name} image={sender.image} size={3.5} />{/if}
		<span class="title display">{task.title}</span>
	</span>
	{#if sender}
		<span class="thanks">
			<span class="heart" aria-hidden="true">+♥</span>
			{sender.name} will appreciate this
		</span>
	{/if}
	{#if task.details}<span class="details">{task.details}</span>{/if}
	{@render children?.()}
</span>

<style>
	.card {
		display: block;
		border-top: 3px solid var(--pink);
		border-radius: 1.25rem;
		padding: 0.9rem 1.1rem;
		overflow-wrap: anywhere;
		/* Keeps the pop-up button's styling out of the card. */
		text-transform: none;
		font-style: normal;
		font-weight: 500;
	}
	/* A picture for each kind, dimmed to keep the text readable. */
	.card {
		background:
			linear-gradient(rgb(16 22 48 / 0.55), rgb(16 22 48 / 0.78)),
			var(--art) center / cover;
		text-shadow: 0 1px 3px #000;
	}
	.task {
		--art: url('/task-battle.svg');
	}
	.errand {
		--art: url('/errand-map.svg');
	}
	.challenge {
		--art: url('/challenge-trophy.svg');
	}
	.head :global(.avatar) {
		border-radius: 50%;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 0.9rem;
	}
	.title {
		font-size: 2rem;
		font-style: normal;
	}
	.thanks,
	.details {
		display: block;
		margin-top: 0.6rem;
		font-family: 'Helvetica Neue', Arial, sans-serif;
		font-size: 1.15rem;
		line-height: 1.4;
		letter-spacing: 0;
	}
	.heart {
		color: var(--pink);
	}
</style>
