<script lang="ts">
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import Avatar from '#lib/components/Avatar.svelte';
	import AvatarPicker from '#lib/components/AvatarPicker.svelte';
	import Nav from '#lib/components/Nav.svelte';
	import { pollBoard } from '#lib/poll.ts';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let copied = $state(false);

	onMount(() => pollBoard());

	async function copyInvite() {
		await navigator.clipboard.writeText(data.inviteLink);
		copied = true;
	}
</script>

<main class="page">
	<Nav canAssign={data.canAssign} />
	<h1>{data.household}</h1>

	{#if data.canRename}
		<section class="panel">
			<h2>Household name</h2>
			<form
				method="post"
				action="?/rename"
				{@attach enhance(
					() =>
						({ update }) =>
							update({ reset: false })
				)}
			>
				<input
					name="name"
					aria-label="Household name"
					maxlength="40"
					required
					value={data.household}
				/>
				{#if form?.renameError}<p class="error" role="alert">{form.renameError}</p>{/if}
				<button>Save name</button>
			</form>
		</section>
	{/if}

	<section class="panel">
		<h2>Your avatar</h2>
		<p>Shown on the requests you send.</p>
		{#each data.members.filter((person) => person.userId === data.userId) as me (me.userId)}
			<AvatarPicker name={me.name} image={me.image} />
		{/each}
	</section>

	{#if data.isBoss}
		<section class="panel">
			<h2>Permissions</h2>
			<form
				method="post"
				action="?/assigning"
				{@attach enhance(
					() =>
						({ update }) =>
							update({ reset: false })
				)}
			>
				<label class="toggle">
					<input
						type="checkbox"
						name="membersCanAssign"
						checked={data.membersCanAssign}
						onchange={(event) => event.currentTarget.form?.requestSubmit()}
					/>
					Members can create and assign requests
				</label>
			</form>
		</section>
	{/if}

	<section class="panel">
		<h2>Invite people</h2>
		<p>Send this link, or give them the code <strong>{data.code}</strong>.</p>
		<p class="link">{data.inviteLink}</p>
		<button type="button" onclick={copyInvite}>{copied ? 'Copied' : 'Copy invite link'}</button>
	</section>

	<section class="panel">
		<h2>Members ({data.members.length})</h2>
		{#if form?.message}<p class="error" role="alert">{form.message}</p>{/if}
		{#each data.members as person (person.userId)}
			<div class="row item">
				<span class="who">
					<Avatar name={person.name} image={person.image} />
					{person.name}
					<small>{person.role === 'boss' ? 'Boss' : 'Member'}</small>
				</span>
				{#if data.isBoss}
					<span class="row">
						<form method="post" action="?/role" {@attach enhance()}>
							<input type="hidden" name="userId" value={person.userId} />
							<input type="hidden" name="role" value={person.role === 'boss' ? 'player' : 'boss'} />
							<button class="quiet">
								{person.role === 'boss' ? 'Make member' : 'Make boss'}
							</button>
						</form>
						{#if person.userId !== data.userId}
							<form
								method="post"
								action="?/remove"
								{@attach enhance(({ cancel }) => {
									if (!confirm(`Remove ${person.name}? Their open tasks will be deleted.`)) {
										cancel();
									}
								})}
							>
								<input type="hidden" name="userId" value={person.userId} />
								<button class="quiet" aria-label="Remove {person.name}">Remove</button>
							</form>
						{/if}
					</span>
				{/if}
			</div>
		{/each}
	</section>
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
	.who {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}
	.link {
		overflow-wrap: anywhere;
		color: var(--cyan);
	}
	small {
		color: var(--gold);
		margin-left: 0.5rem;
	}
</style>
