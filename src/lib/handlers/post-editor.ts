import { Editor, type JSONContent } from '@tiptap/core';
import Document from '@tiptap/extension-document';
import Paragraph from '@tiptap/extension-paragraph';
import Text from '@tiptap/extension-text';
import { UndoRedo } from '@tiptap/extensions';
import { closeHistory } from '@tiptap/pm/history';
import { Slice } from '@tiptap/pm/model';
import { TextSelection } from '@tiptap/pm/state';
import type { Handler } from '#lib/handlers/handler.js';

// One paragraph per line, including empty and trailing lines. Never parse a draft as HTML.
function postDocument(value: string): JSONContent {
	return {
		type: 'doc',
		content: value.split(/\r\n?|\n/).map((line) => ({
			type: 'paragraph',
			content: line ? [{ type: 'text', text: line }] : []
		}))
	};
}

// Open the first/last paragraph so that the surrounding text stays on its original line.
// Slice.size accounts for paragraph boundaries as well as UTF-16 surrogate pairs.
function replaceSelection(editor: Editor, value: string, reselect: boolean) {
	const { state, view } = editor;
	const { content } = state.schema.nodeFromJSON(postDocument(value));
	const replacement = new Slice(content, 1, 1);
	const tr = closeHistory(state.tr).replaceSelection(replacement);
	if (reselect) {
		const end = tr.selection.to;
		tr.setSelection(TextSelection.create(tr.doc, end - replacement.size, end));
	}
	view.dispatch(tr.scrollIntoView());
}

export function createPostEditor(
	element: HTMLElement,
	initialText: string,
	onChange: (value: string) => void,
	onPaste: () => void
) {
	const editor = new Editor({
		element,
		extensions: [
			Document,
			Paragraph.extend({
				// Firefox can report multiline input as one text node. Keep its LF characters.
				whitespace: 'pre',
				addKeyboardShortcuts() {
					return { 'Shift-Enter': () => this.editor.commands.splitBlock() };
				}
			}),
			Text,
			UndoRedo.configure({ depth: 100, newGroupDelay: 1000 })
		],
		content: postDocument(initialText),
		injectCSS: false,
		enableInputRules: false,
		enablePasteRules: false,
		editorProps: {
			// Keep the existing DOM hooks for the public UI and browser tests.
			attributes: { class: 'ql-editor', role: 'textbox', 'aria-multiline': 'true' },
			clipboardTextSerializer: (slice) => slice.content.textBetween(0, slice.content.size, '\n'),
			handleDOMEvents: {
				paste(_view, event) {
					event.preventDefault();
					onPaste();
					replaceSelection(editor, event.clipboardData?.getData('text/plain') ?? '', false);
					return true;
				}
			}
		},
		onUpdate({ editor }) {
			const { doc } = editor.state;
			onChange(doc.textBetween(0, doc.content.size, '\n'));
		}
	});
	return {
		setPlaceholder(value: string) {
			editor.view.dom.dataset.placeholder = value;
			editor.view.dom.setAttribute('aria-label', value);
		},
		setSample(value: string) {
			editor
				.chain()
				.setMeta('addToHistory', false)
				.setContent(postDocument(value), { emitUpdate: false })
				.run();
		},
		transform<T>(handler: Handler<T>, args?: T) {
			editor.view.focus();
			const { selection, doc } = editor.state;
			if (selection.empty) return;
			const source = doc.textBetween(selection.from, selection.to, '\n');
			const result = handler(source, args);
			if (result !== source) replaceSelection(editor, result, true);
		},
		undo() {
			editor.view.focus();
			editor.commands.undo();
		},
		redo() {
			editor.view.focus();
			editor.commands.redo();
		},
		destroy() {
			editor.destroy();
		}
	};
}
export type PostEditor = ReturnType<typeof createPostEditor>;
