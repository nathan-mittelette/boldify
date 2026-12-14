import { expect, test } from '@playwright/test';

test('partial multiline selection, Unicode, plain-text paste and undo/redo stay in sync', async ({
	page
}) => {
	await page.goto('/en/x');
	const editor = page.locator('#editor').getByRole('textbox');
	const preview = page.locator('#text-preview').getByTestId('x-preview-text');
	const action = (name: string) => page.getByRole('button', { name, exact: true }).click();
	const original = '[café\n\ncafe\u0301 👩‍💻]';
	await editor.fill(original);
	await editor.evaluate((element) => {
		const range = document.createRange();
		const first = element.firstElementChild!.firstChild!;
		const last = element.lastElementChild!.firstChild!;
		range.setStart(first, 1);
		range.setEnd(last, last.textContent!.length - 1);
		const selection = window.getSelection()!;
		selection.removeAllRanges();
		selection.addRange(range);
		document.dispatchEvent(new Event('selectionchange'));
	});
	await action('bold');
	const styled = '[𝗰𝗮𝗳𝗲\u0301\n\n𝗰𝗮𝗳𝗲\u0301 👩‍💻]';
	await expect(preview).toHaveJSProperty('textContent', styled);
	await editor.evaluate((element) => {
		const event = new Event('paste', { bubbles: true, cancelable: true });
		Object.defineProperty(event, 'clipboardData', {
			value: {
				getData: (type: string) => (type === 'text/plain' ? '<b>plain</b>\r\n\r\n' : '<b>rich</b>')
			}
		});
		element.dispatchEvent(event);
	});
	const pasted = '[<b>plain</b>\n\n]';
	await expect(preview).toHaveJSProperty('textContent', pasted);
	await expect(editor.locator('b,strong')).toHaveCount(0);
	await action('undo');
	await expect(preview).toHaveJSProperty('textContent', styled);
	await action('undo');
	await expect(preview).toHaveJSProperty('textContent', original);
	await action('redo');
	await expect(preview).toHaveJSProperty('textContent', styled);
	await action('redo');
	await expect(preview).toHaveJSProperty('textContent', pasted);
});
