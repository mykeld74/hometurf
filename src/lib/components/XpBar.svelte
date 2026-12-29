<script lang="ts">
	import type { Progress } from '#lib/game.ts';

	let { stats }: { stats: Progress } = $props();
</script>

<div class="xp">
	<div class="top">
		<span class="display level">LVL {stats.level}</span>
		<span class="rank">{stats.rank}</span>
	</div>
	<div
		class="bar"
		role="progressbar"
		aria-label="Progress toward next level"
		aria-valuemin={0}
		aria-valuemax={stats.needed}
		aria-valuenow={stats.into}
	>
		<div style:width="{(stats.into / stats.needed) * 100}%"></div>
	</div>
	<small>{stats.into} / {stats.needed} to next level · {stats.score} points</small>
</div>

<style>
	.xp {
		min-width: min(18rem, 100%);
		text-align: right;
	}
	.top {
		display: flex;
		justify-content: flex-end;
		align-items: baseline;
		gap: 0.75rem;
	}
	.level {
		font-size: 2.4rem;
		color: var(--gold);
		text-shadow: 2px 2px 0 var(--ink);
	}
	.rank {
		text-transform: uppercase;
		font-weight: 700;
	}
	.bar {
		height: 12px;
		margin: 0.25rem 0;
		background: rgb(0 0 0 / 0.55);
		border: 1px solid rgb(255 255 255 / 0.35);
	}
	.bar div {
		height: 100%;
		background: linear-gradient(90deg, var(--pink), var(--gold));
		transition: width 1s ease-out;
	}
</style>
