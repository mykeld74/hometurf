<script lang="ts">
	import Brand from '#lib/components/Brand.svelte';
	import { enhance } from '$app/forms';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<main class="page">
	<Brand />
	<h1>Find your crew</h1>
	<p>Welcome, {data.name}.</p>
	{#if form?.message}<p class="error" role="alert">{form.message}</p>{/if}

	{#if !data.code}
		<section class="panel">
			<h2>Start a household</h2>
			<p>You will be the boss. Invite everyone else once it exists.</p>
			<form method="post" action="?/create" {@attach enhance()}>
				<label>
					Household name
					<input name="household" maxlength="40" required />
				</label>
				<button>Create household</button>
			</form>
		</section>
	{/if}

	<section class="panel">
		<h2>Join a household</h2>
		<form method="post" action="?/join" {@attach enhance()}>
			<label>
				Invite code
				<input name="code" maxlength="8" autocapitalize="characters" required value={data.code} />
			</label>
			<button>Join</button>
		</form>
	</section>

	<form method="post" action="/logout"><button class="quiet">Sign out</button></form>
</main>
