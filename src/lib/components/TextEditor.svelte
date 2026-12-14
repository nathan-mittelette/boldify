<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import type { PostEditor } from '#lib/handlers/post-editor.js';
	import EditorToolbar from './EditorToolbar.svelte';
	import { get } from 'svelte/store';
	import PostCounter from './PostCounter.svelte';
	import { platforms, type Platform, type TextFormat } from '#lib/models/platform.model.js';
	import { text, draftEdited } from '#lib/stores/text.store.js';
	import { boldHandler } from '#lib/handlers/bold.handler.js';
	import { italicHandler } from '#lib/handlers/italic.handler.js';
	import { underlineHandler } from '#lib/handlers/underline.handler.js';
	import { strikeHandler } from '#lib/handlers/strike.handler.js';
	import { overlineHandler } from '#lib/handlers/overline.handler.js';
	import { locale } from 'svelte-i18n';
	import { platformTranslations } from '#lib/services/platform-i18n.service.js';
	const t = platformTranslations();
	import { listHandler, type ListType } from '#lib/handlers/list.handler.js';
	import { addSnackbar } from '#lib/stores/snackbar.store.js';
	import type { Snackbar } from '#lib/models/snackbar.model.js';
	import {
		trackFormatUsed,
		trackTextCopied,
		trackTextPasted
	} from '#lib/services/clarity.service.js';
	import { onCopy } from '#lib/services/donation-toast.service.js';
	import { triggerCoffeeCue } from '#lib/stores/coffee-cue.store.js';
	import { prepareTextForLinkedIn } from '#lib/utils/linkedin-text.js';

	let { platform = 'linkedin' }: { platform?: Platform } = $props();
	const config = $derived(platforms[platform]);
	const editorKey = (key: string) => `${config.i18n}.${key}`;
	let disposed = false;

	let editorRef: HTMLDivElement;

	const copyToClipboard = async () => {
		// LinkedIn strips truly empty lines on paste — put a zero-width space on them.
		// X (Twitter) is not affected: copy the raw text there.
		const textToCopy = platform === 'linkedin' ? prepareTextForLinkedIn($text) : $text;
		await navigator.clipboard.writeText(textToCopy);
		trackTextCopied($text);

		// arm the donation toast; it fires later at a natural moment (tab return / re-copy / safety delay)
		onCopy();
		// play a one-shot steam cue on the navbar coffee button (the converting channel)
		triggerCoffeeCue();

		addSnackbar({
			title: $t('editor.copied'),
			description: $t(editorKey('copied_description'))
		} as Snackbar);
	};

	const handlers = {
		bold: boldHandler,
		italic: italicHandler,
		underline: underlineHandler,
		strike: strikeHandler,
		overline: overlineHandler
	};

	function onAction(action: TextFormat | ListType | 'undo' | 'redo') {
		if (!editor) return;
		if (action === 'undo' || action === 'redo') return editor[action]();
		if (action === 'ordered' || action === 'bullet') {
			trackFormatUsed(action === 'ordered' ? 'ordered_list' : 'bullet_list');
			return editor.transform(listHandler, action);
		}
		trackFormatUsed(action);
		editor.transform(handlers[action]);
	}

	let editor = $state.raw<PostEditor>();

	onMount(async () => {
		const { createPostEditor } = await import('#lib/handlers/post-editor.js');
		if (disposed) return;
		editor = createPostEditor(
			editorRef,
			get(text),
			(value) => {
				draftEdited.set(true);
				text.set(value);
			},
			trackTextPasted
		);
	});

	$effect(() => {
		if (!editor) return;
		editor.setPlaceholder($t(editorKey('placeholder')));
		if (!$draftEdited) {
			const sample = $t(editorKey('default_text'));
			editor.setSample(sample);
			text.set(sample);
		}
	});

	onDestroy(() => {
		disposed = true;
		editor?.destroy();
	});
</script>

<section class="min-w-0 pt-12 text-center lg:pb-12 lg:grid lg:row-span-2 lg:grid-rows-subgrid">
	<div class="px-4 lg:px-8">
		<h2 class="text-3xl md:text-4xl font-bold mb-4">
			{$t('editor.section_title')}
		</h2>
		<div class="h-1 w-24 bg-primary mx-auto mb-6 rounded-full"></div>
		<p class="text-lg text-neutral-600 max-w-2xl mx-auto mb-8">
			{$t('editor.section_description')}
		</p>
	</div>
	<div>
		<article
			class="w-full max-w-xl mx-auto rounded-xl shadow-lg border border-neutral-200 overflow-hidden bg-white animate-fade-in"
			data-clarity-mask="true"
		>
			<EditorToolbar formats={config.formats} {onAction} ready={!!editor} />
			<div id="editor" bind:this={editorRef}></div>
			<div
				class="w-full border-t border-neutral-200 p-3 flex flex-wrap justify-between items-center gap-2"
			>
				<button
					onclick={copyToClipboard}
					class="btn btn-primary py-2 px-4 text-sm cursor-pointer"
					aria-label="Copy to clipboard"
				>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						fill="none"
						viewBox="0 0 24 24"
						stroke-width="2"
						stroke="currentColor"
						class="size-4 mr-2"
					>
						<path
							stroke-linecap="round"
							stroke-linejoin="round"
							d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75"
						/>
					</svg>
					{$t('editor.copy')}
				</button>
				<PostCounter {platform} content={$text} />
			</div>
			{#if platform === 'x'}<p class="text-sm text-neutral-600 px-3 pb-3">
					{$t('x.copy_hint')}
				</p>{/if}
		</article>
		{#if $locale === 'tr'}
			<div
				class="mt-2 px-3 py-2 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-700"
			>
				{$t('editor.unicode_limitation_notice')}
			</div>
		{/if}
	</div>
</section>

<style lang="scss">
	article:focus-within {
		border-color: var(--color-primary);
		box-shadow:
			0 0 0 3px color-mix(in srgb, var(--color-primary) 12%, transparent),
			var(--shadow-lg);
	}
	#editor,
	#editor :global(.tiptap) {
		min-height: 14rem;
	}
	#editor :global(.tiptap) {
		max-height: max(14rem, 50vh);
		overflow-y: auto;
		cursor: text;
		outline: none;
		text-align: left;
		padding: 1.125rem;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		line-height: 1.6;
		color: var(--color-text);
		tab-size: 4;

		&::selection,
		:global(p)::selection {
			background: color-mix(in srgb, var(--color-primary) 20%, transparent);
		}

		&:has(> :global(p:only-child > br:only-child))::before {
			content: attr(data-placeholder);
			float: left;
			height: 0;
			color: var(--color-text-light);
			pointer-events: none;
		}
	}
</style>
