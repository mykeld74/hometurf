<script lang="ts">
	import '../app.css';
	import Backdrop from '#lib/components/Backdrop.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>Home Turf: Chore Wars</title>
</svelte:head>

<Backdrop />
{@render children()}
