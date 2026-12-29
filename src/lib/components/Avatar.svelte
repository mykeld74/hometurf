<script lang="ts">
	let {
		name,
		image,
		size = 2.5
	}: { name: string; image?: string | null; size?: number } = $props();
</script>

<span class="avatar" style:width="{size}rem" style:height="{size}rem" aria-hidden="true">
	{#if image}
		<img src={image} alt="" />
	{:else}
		{name.slice(0, 1).toUpperCase()}
	{/if}
</span>

<style>
	.avatar {
		flex: none;
		display: grid;
		place-items: center;
		overflow: hidden;
		background: var(--pink);
		color: var(--ink);
		font-weight: 800;
		font-size: 1.4rem;
		border: 2px solid var(--pink);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
