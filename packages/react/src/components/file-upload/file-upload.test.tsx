import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldLabel } from '../field/field.tsx';
import { FileUploader, formatFileSize, type FileUploadTools } from './file-upload.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const file = (name: string, size = 10, type = 'text/plain') => new File([new Uint8Array(size)], name, { type, lastModified: 1 });
const input = () => document.querySelector<HTMLInputElement>('[data-slot=file-upload-input]')!;
const rows = () => [...document.querySelectorAll<HTMLElement>('[data-slot=file-upload-item]:not([data-ghost])')];

function pick(...files: File[]): void {
  const data = new DataTransfer();
  files.forEach((item) => data.items.add(item));
  input().files = data.files;
  input().dispatchEvent(new Event('change', { bubbles: true }));
}

function drag(type: string, ...files: File[]): void {
  const data = new DataTransfer();
  files.forEach((item) => data.items.add(item));
  document
    .querySelector('[data-slot=file-upload-dropzone]')!
    .dispatchEvent(new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true, clientX: 40, clientY: 40 }));
}

describe('FileUploader', () => {
  it('lists chosen files with their size and removes them, moving focus on', async () => {
    const onValueChange = vi.fn();
    await render(<FileUploader multiple onValueChange={onValueChange} />);
    pick(file('a.txt', 2400), file('b.txt'));
    await expect.element(page.getByText('2.4 kB')).toBeVisible();
    expect(rows()).toHaveLength(2);
    expect(input().files).toHaveLength(2);
    await page.getByRole('button', { name: 'Remove a.txt' }).click();
    expect(rows()).toHaveLength(1);
    await expect.element(page.getByRole('button', { name: 'Remove b.txt' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('button', { name: 'Browse files' })).toHaveFocus();
    expect(onValueChange).toHaveBeenLastCalledWith([]);
  });

  it('replaces the file when only one is allowed', async () => {
    await render(<FileUploader />);
    pick(file('a.txt'));
    await expect.poll(() => rows().length).toBe(1);
    pick(file('b.txt'));
    await expect.element(page.getByRole('button', { name: 'Remove b.txt' })).toBeVisible();
    expect(rows()).toHaveLength(1);
  });

  it('says which file was refused and why', async () => {
    const onReject = vi.fn();
    await render(<FileUploader multiple accept=".txt" maxSize={1000} maxFiles={1} onReject={onReject} />);
    pick(file('photo.png'), file('big.txt', 2000), file('ok.txt'), file('extra.txt'));
    await expect.element(page.getByText('photo.png cannot be used here. Choose TXT.')).toBeVisible();
    await expect.element(page.getByText('big.txt is 2 kB. The limit is 1 kB.')).toBeVisible();
    await expect.element(page.getByText('extra.txt was not added. You can add 1 at most.')).toBeVisible();
    expect(rows()).toHaveLength(1);
    expect(onReject.mock.calls[0]?.[0]).toHaveLength(3);
    expect((await findViolations()).join('\n')).toBe('');
    await page.getByRole('button', { name: 'Dismiss' }).click();
    await expect.poll(() => document.querySelector('[data-slot=file-upload-rejections]')).toBeNull();
  });

  it('opens a slot while files are dragged over and takes what is dropped', async () => {
    await render(<FileUploader multiple />);
    drag('dragover', file('a.txt'), file('b.txt'));
    await expect.element(page.getByText('Drop to add 2 files')).toBeInTheDocument();
    drag('drop', file('a.txt'), file('b.txt'));
    await expect.poll(() => rows().length).toBe(2);
    expect(document.querySelector('[data-slot=file-upload-slot]')).toBeNull();
  });

  it('closes the slot when the files are taken away again', async () => {
    await render(<FileUploader multiple />);
    drag('dragover', file('a.txt'));
    await expect.element(page.getByText('Drop to add 1 file')).toBeInTheDocument();
    drag('dragleave', file('a.txt'));
    await expect.poll(() => document.querySelector('[data-slot=file-upload-slot]')?.getBoundingClientRect().height).toBe(0);
  });

  it('names one added file and counts several', async () => {
    const spoken = (): string => [...document.querySelectorAll('[data-snitt-announcer]')].map((node) => node.textContent).join('|');
    await render(<FileUploader multiple />);
    pick(file('a.txt'));
    await expect.poll(spoken).toContain('a.txt added');
    pick(file('b.txt'), file('c.txt'));
    await expect.poll(spoken).toContain('2 files added');
  });

  it('takes its name from the field around it', async () => {
    await render(
      <Field name="receipt">
        <FieldLabel>Receipt</FieldLabel>
        <FileUploader />
      </Field>,
    );
    await expect.element(page.getByRole('group', { name: 'Receipt' })).toBeInTheDocument();
  });

  it('adds pasted files', async () => {
    await render(<FileUploader />);
    const data = new DataTransfer();
    data.items.add(file('shot.png', 10, 'image/png'));
    page
      .getByRole('button', { name: 'Browse files' })
      .element()
      .dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    await expect.element(page.getByRole('button', { name: 'Remove shot.png' })).toBeVisible();
  });

  it('uploads a few at a time, reports progress, fails, retries and finishes', async () => {
    const calls: { file: File; tools: FileUploadTools; resolve: () => void; reject: (error: Error) => void }[] = [];
    const upload = vi.fn(
      (item: File, tools: FileUploadTools) =>
        new Promise<void>((resolve, reject) => {
          calls.push({ file: item, tools, resolve, reject });
        }),
    );
    const onUploaded = vi.fn();
    await render(<FileUploader multiple concurrency={1} upload={upload} onUploaded={onUploaded} />);
    pick(file('a.txt'), file('b.txt'));
    await expect.poll(() => calls.length).toBe(1);
    calls[0]!.tools.onProgress(0.5);
    await expect.element(page.getByRole('progressbar', { name: 'Uploading a.txt' })).toHaveAttribute('aria-valuenow', '50');
    expect((await findViolations()).join('\n')).toBe('');
    calls[0]!.reject(new Error('The server is busy. Try again.'));
    await expect.element(page.getByText('The server is busy. Try again.', { exact: true })).toBeVisible();
    await expect.poll(() => calls.length).toBe(2);
    await page.getByRole('button', { name: 'Try a.txt again' }).click();
    calls[1]!.resolve();
    await expect.poll(() => calls.length).toBe(3);
    calls[2]!.resolve();
    await expect.poll(() => onUploaded.mock.calls.length).toBe(2);
    await expect.poll(() => page.getByRole('progressbar').query()).toBeNull();
  });

  it('aborts the upload of a removed file', async () => {
    let signal: AbortSignal | undefined;
    await render(
      <FileUploader
        upload={(_, tools) => {
          signal = tools.signal;
          return new Promise(() => {});
        }}
      />,
    );
    pick(file('a.txt'));
    await expect.poll(() => signal).toBeDefined();
    await page.getByRole('button', { name: 'Remove a.txt' }).click();
    await expect.poll(() => signal?.aborted).toBe(true);
  });

  it('takes nothing when disabled', async () => {
    await render(<FileUploader disabled />);
    await expect.element(page.getByRole('button', { name: 'Browse files' })).toBeDisabled();
    drag('drop', file('a.txt'));
    expect(rows()).toHaveLength(0);
  });

  it('formats sizes', () => {
    expect(formatFileSize(512, 'en-US')).toBe('512 bytes');
    expect(formatFileSize(5_000_000, 'en-US')).toBe('5 MB');
  });
});
