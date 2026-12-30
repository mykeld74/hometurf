<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Brand from './Brand.svelte';

	let { canAssign }: { canAssign: boolean } = $props();

	const links = $derived([
		{ href: resolve('/tasks'), label: 'To do' },
		...(canAssign ? [{ href: resolve('/boss'), label: 'Assign' }] : []),
		{ href: resolve('/scores'), label: 'Scores' },
		{ href: resolve('/household'), label: 'Household' }
	]);
</script>

<nav aria-label="Main">
	<div class="title"><Brand /></div>
	<div class="links">
		{#each links as link (link.href)}
			<a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}>
				{link.label}
			</a>
		{/each}
	</div>
	<form method="post" action="/logout"><button class="quiet">Sign out</button></form>
</nav>

<style>
	nav {
		display: grid;
		grid-template-columns: 1fr auto;
		grid-template-areas:
			'title title'
			'links out';
		align-items: center;
		gap: 1rem 0.5rem;
	}
	.title {
		grid-area: title;
	}
	.title :global(.brand) {
		margin: 0;
	}
	.links {
		grid-area: links;
		display: flex;
		gap: 0.5rem;
	}
	a {
		font:
			800 italic 1.25rem 'Barlow Condensed',
			sans-serif;
		text-transform: uppercase;
		text-decoration: none;
		text-align: center;
		white-space: nowrap;
		color: #fff;
		background: var(--panel);
		padding: 0.4rem 0.8rem;
	}
	a[aria-current] {
		background: var(--gold);
		color: var(--ink);
	}
	form {
		grid-area: out;
	}
	/* Phones: sign out moves up beside the name, and the links share one full-width row. */
	@media (max-width: 36rem) {
		nav {
			grid-template-areas:
				'title out'
				'links links';
		}
		.links {
			gap: 0.25rem;
		}
		a {
			flex: 1 0 auto;
			font-size: 1.1rem;
			padding: 0.55rem 0.3rem;
		}
		button {
			font-size: 0.85rem;
			padding: 0.3rem 0.5rem;
		}
	}
</style>
