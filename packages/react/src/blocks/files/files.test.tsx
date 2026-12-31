import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeBlock } from '../../../test/blocks.tsx';
import Files from './files.tsx';

describeBlock('files', Files);

const names = (): string[] =>
  [...document.querySelectorAll('li[data-id]:not([data-ghost]) [data-slot="editable-preview"]')].map((node) => node.textContent ?? '');
const button = (name: string) => page.getByRole('button', { name, exact: true });
const heading = (name: string) => page.getByRole('heading', { level: 1, name });

describe('the file manager', () => {
  it('opens a folder by its picture and by its name, and keeps focus on the page', async () => {
    await render(<Files />);
    await userEvent.click(button('Open Spring 2027 samples'));
    await expect.element(heading('Spring 2027 samples')).toBeInTheDocument();
    expect(document.activeElement?.textContent).toBe('Spring 2027 samples');
    expect(names()).toEqual(['Anorak, moss.jpg', 'Day pack, sky.jpg']);
    await userEvent.click(button('All files'));
    await userEvent.click(page.getByText('Price lists', { exact: true }).last());
    await expect.element(heading('Price lists')).toBeInTheDocument();
  });

  it('shows the same files as a list', async () => {
    await render(<Files />);
    const before = names();
    await userEvent.click(page.getByRole('radio', { name: 'List' }));
    await expect.element(page.getByRole('radio', { name: 'List' })).toBeChecked();
    expect(names()).toEqual(before);
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('searches every folder and says when nothing matches', async () => {
    await render(<Files />);
    await userEvent.fill(page.getByRole('searchbox', { name: 'Search all files' }), 'invoice');
    await expect.poll(names).toEqual(['Invoices', 'Invoice 1042, Lindqvist.pdf', 'Invoice 1041, Berg.pdf']);
    await userEvent.fill(page.getByRole('searchbox', { name: 'Search all files' }), 'kayak');
    await expect.element(page.getByRole('heading', { name: 'No files match' })).toBeVisible();
    await userEvent.click(button('Back to the folder'));
    await expect.poll(() => names().length).toBe(7);
  });

  it('renames a file from its menu, refuses a taken name and gives focus back', async () => {
    await render(<Files />);
    await userEvent.click(button('Actions for Camp at dusk.jpg'));
    await userEvent.click(page.getByRole('menuitem', { name: 'Rename' }));
    const field = page.getByRole('textbox', { name: 'name of Camp at dusk.jpg' });
    await expect.element(field).toHaveFocus();
    await settled();
    await expect.element(field).toHaveFocus();
    await userEvent.fill(field, 'Kebnekaise ridge.jpg');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByText('That name is taken in this folder.').last()).toBeVisible();
    await userEvent.fill(field, 'Camp two.jpg');
    await userEvent.keyboard('{Enter}');
    await expect.element(button('Actions for Camp two.jpg')).toHaveFocus();
  });

  it('renames with F2 and leaves the name alone on Escape', async () => {
    await render(<Files />);
    button('Open Camp at dusk.jpg').element().focus();
    await userEvent.keyboard('{F2}');
    await expect.element(page.getByRole('textbox', { name: 'name of Camp at dusk.jpg' })).toHaveFocus();
    await userEvent.keyboard('x{Escape}');
    await expect.element(button('Actions for Camp at dusk.jpg')).toHaveFocus();
    expect(names()).toContain('Camp at dusk.jpg');
  });

  it('deletes with the Delete key, moves focus to the neighbour, and can undo', async () => {
    await render(<Files />);
    button('Open Kebnekaise ridge.jpg').element().focus();
    await userEvent.keyboard('{Delete}');
    await expect.poll(() => names().includes('Kebnekaise ridge.jpg')).toBe(false);
    await expect.element(button('Actions for Trail pack 28 l.jpg')).toHaveFocus();
    await userEvent.click(button('Undo'));
    await expect.poll(() => names().includes('Kebnekaise ridge.jpg')).toBe(true);
  });

  it('opens a picture in the viewer and returns to it', async () => {
    await render(<Files />);
    await userEvent.click(button('Open Kebnekaise ridge.jpg'));
    await expect.element(page.getByRole('dialog', { name: 'Picture viewer' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(button('Open Kebnekaise ridge.jpg')).toHaveFocus();
  });

  it('shows the facts about a document', async () => {
    await render(<Files />);
    await userEvent.click(button('All files'));
    await userEvent.click(button('Open How we name files.txt'));
    await expect.element(page.getByRole('dialog', { name: 'How we name files.txt' })).toBeVisible();
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('makes a folder and asks for its name at once', async () => {
    await render(<Files />);
    await userEvent.click(button('New folder'));
    const field = page.getByRole('textbox', { name: 'name of New folder' });
    await expect.element(field).toHaveFocus();
    await userEvent.fill(field, 'Autumn');
    await userEvent.keyboard('{Enter}');
    await expect.element(button('Open Autumn')).toBeVisible();
    await userEvent.click(button('Open Autumn'));
    await expect.element(page.getByRole('heading', { name: 'This folder is empty' })).toBeVisible();
  });

  it('uploads into the folder that is open', async () => {
    await render(<Files />);
    const input = document.querySelector<HTMLInputElement>('input[type="file"]') as HTMLInputElement;
    await userEvent.upload(input, new File(['a note'], 'Packing list.txt', { type: 'text/plain' }));
    await expect.element(button('Open Packing list.txt'), { timeout: 5000 }).toBeVisible();
    await expect.poll(() => document.querySelectorAll('[data-slot="file-upload-list"] li:not([data-ghost])').length).toBe(0);
  });
});
