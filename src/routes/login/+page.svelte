<script lang="ts">
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let choice = $state<boolean>();
	// Someone arriving from an invite link most likely needs a new account.
	const signingUp = $derived(choice ?? !!data.code);
</script>

<main class="page">
	<h1>Home<br />Turf:<span class="subtitle">Chore Wars</span></h1>
	<section class="panel">
		<h2>{signingUp ? 'New account' : 'Sign in'}</h2>
		<form method="post" action={signingUp ? '?/signUp' : '?/signIn'} {@attach enhance()}>
			<input type="hidden" name="code" value={data.code} />
			{#if signingUp}
				<label>
					Name
					<input name="name" autocomplete="nickname" maxlength="40" required value={form?.name} />
				</label>
			{/if}
			<label>
				Email
				<input type="email" name="email" autocomplete="email" required value={form?.email} />
			</label>
			<label>
				Password (8+ characters)
				<input
					type="password"
					name="password"
					minlength="8"
					autocomplete={signingUp ? 'new-password' : 'current-password'}
					required
				/>
			</label>
			{#if form?.message}<p class="error" role="alert">{form.message}</p>{/if}
			<button>{signingUp ? 'Create account' : 'Sign in'}</button>
		</form>
	</section>
	<button class="quiet" type="button" onclick={() => (choice = !signingUp)}>
		{signingUp ? 'I already have an account' : 'I need an account'}
	</button>
</main>

<style>
	.subtitle {
		display: block;
		margin-top: 0.4rem;
		font-size: 0.45em;
		color: var(--cyan);
		text-shadow: none;
	}
</style>
