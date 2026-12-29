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
	<Brand />
	{#each links as link (link.href)}
		<a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}>
			{link.label}
		</a>
	{/each}
	<form method="post" action="/logout"><button class="quiet">Sign out</button></form>
</nav>

<style>
	nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.5rem;
	}
	a {
		font:
			800 italic 1.25rem 'Barlow Condensed',
			sans-serif;
		text-transform: uppercase;
		text-decoration: none;
		color: #fff;
		background: var(--panel);
		padding: 0.4rem 0.8rem;
	}
	a[aria-current] {
		background: var(--gold);
		color: var(--ink);
	}
	form {
		margin-left: auto;
	}
</style>
