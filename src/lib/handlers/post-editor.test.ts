import { describe, expect, it, vi } from 'vitest';
import { createPostEditor } from './post-editor';

describe('final post content', () => {
	it.each(['', '\n', 'hello\n', 'hello\n\n\n', 'hello', '  a\n\n  b ', '<b>café</b> 👨‍👩‍👧‍👦'])(
		'preserves exactly the user-entered lines for %j',
		(value) => {
			const element = document.createElement('div');
			const change = vi.fn();

			const editor = createPostEditor(element, 'sample', change, vi.fn());
			try {
				editor.setSample(value);
				expect(change).not.toHaveBeenCalled();
				expect([...element.querySelectorAll('p')].map((p) => p.textContent).join('\n')).toBe(value);
				expect(element.querySelector('b')).toBeNull();
			} finally {
				editor.destroy();
			}
		}
	);
});
