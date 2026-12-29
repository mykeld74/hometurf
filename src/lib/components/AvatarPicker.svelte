<script lang="ts">
	import { enhance } from '$app/forms';
	import Avatar from './Avatar.svelte';
	import { AVATAR_PIXELS } from '#lib/game.ts';

	let { name, image }: { name: string; image?: string | null } = $props();
	let error = $state('');
	let form: HTMLFormElement;
	let value: HTMLInputElement;

	/** Crops the middle square and shrinks it, so only a few kilobytes are sent. */
	async function choose(event: Event & { currentTarget: HTMLInputElement }) {
		const input = event.currentTarget;
		const file = input.files?.[0];
		if (!file) return;
		error = '';
		try {
			const bitmap = await createImageBitmap(file);
			const side = Math.min(bitmap.width, bitmap.height);
			const canvas = document.createElement('canvas');
			canvas.width = canvas.height = AVATAR_PIXELS;
			const context = canvas.getContext('2d')!;
			// JPEG has no transparency; this keeps see-through areas from turning black.
			context.fillStyle = '#fff';
			context.fillRect(0, 0, AVATAR_PIXELS, AVATAR_PIXELS);
			const x = (bitmap.width - side) / 2;
			const y = (bitmap.height - side) / 2;
			context.drawImage(bitmap, x, y, side, side, 0, 0, AVATAR_PIXELS, AVATAR_PIXELS);
			value.value = canvas.toDataURL('image/jpeg', 0.85);
			form.requestSubmit();
		} catch {
			error = 'That file is not a picture this browser can read.';
		}
		input.value = '';
	}
</script>

<div class="picker">
	<Avatar {name} {image} size={5} />
	<form bind:this={form} method="post" action="?/avatar" {@attach enhance()}>
		<input bind:this={value} type="hidden" name="avatar" />
		<label>
			Upload a picture
			<input type="file" accept="image/*" onchange={choose} />
		</label>
		{#if error}<p class="error" role="alert">{error}</p>{/if}
	</form>
	{#if image}
		<form method="post" action="?/avatar" {@attach enhance()}>
			<input type="hidden" name="avatar" value="" />
			<button class="quiet">Remove picture</button>
		</form>
	{/if}
</div>

<style>
	.picker {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 1rem;
	}
</style>
