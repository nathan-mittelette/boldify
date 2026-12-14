<script lang="ts">
	import type { TextFormat } from '#lib/models/platform.model.js';
	import type { ListType } from '#lib/handlers/list.handler.js';

	type Action = TextFormat | ListType | 'undo' | 'redo';
	let {
		formats,
		onAction,
		ready
	}: {
		formats: readonly TextFormat[];
		onAction: (action: Action) => void;
		ready: boolean;
	} = $props();

	const icons: Record<Action, string> = {
		undo: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 6 6v2',
		redo: 'M15 5l5 5-5 5m5-5H10a6 6 0 0 0-6 6v2',
		bold: 'M7 4h6a4 4 0 0 1 0 8H7zm0 8h7a4 4 0 0 1 0 8H7z',
		italic: 'M10 4h9M5 20h9m1-16L9 20',
		underline: 'M6 4v7a6 6 0 0 0 12 0V4M4 21h16',
		strike: 'M17 7c-.8-4.4-10-4.1-10 0 0 1 .4 1.7 1.3 2.2M3 12h18m-5.3 2.7C20 20 8.5 22 6 17',
		overline: 'M6 7v7a6 6 0 0 0 12 0V7M4 3h16',
		ordered: 'M10 6h11M10 12h11M10 18h11M3 5l2-1v5M3 9h4M3 15c.2-2.8 5-2.3 3.5.5L3 19h4',
		bullet: 'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1'
	};
</script>

{#snippet tool(action: Action)}
	{@const list = action === 'ordered' || action === 'bullet'}
	<button
		type="button"
		class={list ? 'ql-list' : 'ql-' + action}
		value={list ? action : undefined}
		aria-label={list ? action + ' list' : action}
		disabled={!ready}
		onmousedown={(e) => e.preventDefault()}
		onclick={() => onAction(action)}
	>
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width={action === 'bold' ? 3 : 2}
			stroke-linejoin="round"
			stroke-linecap="round"
			aria-hidden="true"
		>
			<path d={icons[action]} />
		</svg>
	</button>
{/snippet}

<div id="toolbar" class="flex flex-wrap items-center bg-neutral-50 border-b border-neutral-200">
	<span>{@render tool('undo')}{@render tool('redo')}</span>
	<span>
		{#each formats as format (format)}{@render tool(format)}{/each}
	</span>
	<span>{@render tool('ordered')}{@render tool('bullet')}</span>
</div>

<style lang="scss">
	#toolbar {
		padding: 0.5rem;
		gap: 0.375rem;
		container-type: inline-size;
	}
	span {
		display: flex;
		align-items: center;
		&:not(:first-child)::before {
			content: '';
			background: var(--color-neutral-300);
			width: 1px;
			height: 1.25rem;
			margin-right: 0.375rem;
		}
	}
	button {
		display: grid;
		place-items: center;
		height: 2.375rem;
		width: clamp(1.75rem, calc((100cqw - 1.75rem) / 9), 2.375rem);
		color: var(--color-neutral-700);
		border-radius: 0.5rem;
		cursor: pointer;
		&:hover,
		&:focus-visible,
		&:active {
			background: color-mix(in srgb, var(--color-primary) 10%, transparent);
			color: var(--color-primary);
		}
		&:focus-visible {
			outline: 2px solid currentColor;
		}
		&:active {
			background: color-mix(in srgb, var(--color-primary) 20%, transparent);
		}
		svg {
			width: 1.125rem;
			height: 1.125rem;
		}
	}
	@media (max-width: 22rem) {
		#toolbar {
			gap: 0.25rem;
		}
		span:not(:first-child)::before {
			margin-right: 0.1875rem;
		}
	}
</style>
