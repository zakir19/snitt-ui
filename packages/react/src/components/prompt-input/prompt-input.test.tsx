import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { findViolations } from '../../../test/a11y.ts';
import type { ChatStatus } from '../message/types.ts';
import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputAttachments,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  type PromptInputMenu,
  type PromptInputProps,
} from './prompt-input.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Box({ menus, ...props }: PromptInputProps & { menus?: PromptInputMenu[] }) {
  return (
    <PromptInput {...props}>
      <PromptInputAttachments />
      <PromptInputTextarea menus={menus} />
      <PromptInputToolbar>
        <PromptInputAttachButton />
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}

const field = () => page.getByRole('textbox', { name: 'Message' });
const problem = (): string => document.querySelector('[data-slot=prompt-input-problem]')?.textContent ?? '';
const element = (): HTMLTextAreaElement => field().element() as HTMLTextAreaElement;
const file = (name: string, type: string, size = 3): File => new File(['x'.repeat(size)], name, { type });

function paste(...files: File[]): void {
  const data = new DataTransfer();
  files.forEach((entry) => data.items.add(entry));
  element().dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
}

describe('PromptInput', () => {
  it('sends on Enter, not on Shift Enter or while composing', async () => {
    const onSubmit = vi.fn();
    await render(<Box onSubmit={onSubmit} />);
    await field().fill('Hej');
    element().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true }));
    element().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true }));
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}då');
    await userEvent.keyboard('{Enter}');
    expect(onSubmit).toHaveBeenCalledWith({ text: 'Hej\ndå', files: [] });
    await expect.element(field()).toHaveValue('');
  });

  it('does not send nothing, and keeps focus on the button after sending', async () => {
    const onSubmit = vi.fn();
    await render(<Box onSubmit={onSubmit} />);
    const send = page.getByRole('button', { name: 'Send' });
    await expect.element(send).toHaveAttribute('aria-disabled', 'true');
    await field().fill('   ');
    await userEvent.keyboard('{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
    await field().fill('Hi');
    await send.click();
    await expect.element(send).toHaveFocus();
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('gives the text back when sending fails', async () => {
    await render(<Box onSubmit={() => Promise.reject(new Error('offline'))} />);
    await field().fill('Important');
    await userEvent.keyboard('{Enter}');
    await expect.element(field()).toHaveValue('Important');
    await expect.poll(problem).toBe('Not sent. Your message is back in the box.');
  });

  it('turns into stop while a reply runs, and stop does not send', async () => {
    const onStop = vi.fn();
    const onSubmit = vi.fn();
    function Example() {
      const [status, setStatus] = useState<ChatStatus>('streaming');
      return (
        <Box
          status={status}
          onSubmit={onSubmit}
          onStop={() => {
            onStop();
            setStatus('ready');
          }}
        />
      );
    }
    await render(<Example />);
    await field().fill('next');
    await userEvent.keyboard('{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
    await expect.element(field()).toHaveValue('next');
    await page.getByRole('button', { name: 'Stop' }).click();
    expect(onStop).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
    await expect.element(page.getByRole('button', { name: 'Send' })).toBeVisible();
  });

  it('queues while running, with stop still there', async () => {
    const onQueue = vi.fn();
    await render(<Box status="streaming" onQueue={onQueue} onStop={() => {}} />);
    await field().fill('later');
    await expect.element(page.getByRole('button', { name: 'Stop' })).toBeVisible();
    await page.getByRole('button', { name: 'Add to the queue' }).click();
    expect(onQueue).toHaveBeenCalledWith({ text: 'later', files: [] });
    await expect.element(field()).toHaveValue('');
  });

  it('works with a draft the app keeps', async () => {
    function Example() {
      const [draft, setDraft] = useState('Saved');
      return (
        <>
          <Box value={draft} onValueChange={setDraft} />
          <output>{draft}</output>
        </>
      );
    }
    await render(<Example />);
    await expect.element(field()).toHaveValue('Saved');
    await field().fill('New');
    expect(document.querySelector('output')?.textContent).toBe('New');
  });

  it('takes pasted files and turns away the wrong ones', async () => {
    const onSubmit = vi.fn();
    const onFileReject = vi.fn();
    await render(<Box accept=".pdf" maxSize={10} maxFiles={1} onSubmit={onSubmit} onFileReject={onFileReject} />);
    paste(file('a.txt', 'text/plain'));
    await expect.poll(problem).toBe('a.txt is not a kind of file you can attach here.');
    paste(file('big.pdf', 'application/pdf', 20));
    await expect.poll(problem).toBe('big.pdf is too large to attach.');
    paste(file('ok.pdf', 'application/pdf'), file('two.pdf', 'application/pdf'));
    await expect.poll(problem).toBe('No room for two.pdf. Remove a file first.');
    expect(onFileReject).toHaveBeenCalledTimes(3);
    await page.getByRole('button', { name: 'Send' }).click();
    expect(onSubmit.mock.calls[0]?.[0].files.map((entry: File) => entry.name)).toEqual(['ok.pdf']);
  });

  it('takes dropped files', async () => {
    await render(<Box />);
    const form = document.querySelector('form') as HTMLFormElement;
    const data = new DataTransfer();
    data.items.add(file('drop.csv', 'text/csv'));
    form.dispatchEvent(new DragEvent('dragover', { dataTransfer: data, bubbles: true, cancelable: true }));
    await expect.poll(() => form.hasAttribute('data-dragging')).toBe(true);
    form.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
    await expect.element(page.getByRole('button', { name: 'Remove drop.csv' })).toBeVisible();
    expect(form.hasAttribute('data-dragging')).toBe(false);
  });

  it('opens a menu as you type and chooses with the keyboard', async () => {
    const onSubmit = vi.fn();
    const menus: PromptInputMenu[] = [
      { trigger: '@', items: [{ value: 'maja' }, { value: 'noor' }] },
      { trigger: '/', items: [{ value: 'late', label: 'Late orders' }], onSelect: () => 'Late: ' },
    ];
    await render(<Box menus={menus} onSubmit={onSubmit} />);
    await field().click();
    await userEvent.keyboard('Ask @');
    await expect.element(page.getByRole('listbox')).toBeVisible();
    expect(await findViolations()).toEqual([]);
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(page.getByRole('option', { name: 'noor' })).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Enter}');
    await expect.element(field()).toHaveValue('Ask @noor ');
    expect(onSubmit).not.toHaveBeenCalled();
    await userEvent.keyboard('@');
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => page.getByRole('listbox').query()).toBeNull();
    await userEvent.keyboard('{Backspace}/la');
    await page.getByRole('option', { name: 'Late orders' }).click();
    await expect.element(field()).toHaveValue('Ask @noor Late: ');
    await expect.element(field()).toHaveFocus();
  });

  it('counts one match and several', async () => {
    const spoken = (): string => [...document.querySelectorAll('[data-snitt-announcer]')].map((node) => node.textContent).join('|');
    await render(<Box menus={[{ trigger: '@', items: [{ value: 'maja' }, { value: 'noor' }] }]} />);
    await field().click();
    await userEvent.keyboard('@');
    await expect.poll(spoken).toContain('2 matches');
    await userEvent.keyboard('ma');
    await expect.poll(spoken).toContain('1 match');
    expect(spoken()).not.toContain('1 matches');
  });

  it('can be disabled', async () => {
    await render(<Box disabled />);
    await expect.element(field()).toBeDisabled();
    await expect.element(page.getByRole('button', { name: 'Attach files' })).toBeDisabled();
  });

  it('keeps its files while it is disabled', async () => {
    const screen = await render(<Box />);
    paste(file('invoice.pdf', 'application/pdf'));
    await expect.element(page.getByRole('button', { name: 'Remove invoice.pdf' })).toBeInTheDocument();
    await screen.rerender(<Box disabled />);
    await expect.element(page.getByText('invoice.pdf')).toBeInTheDocument();
    expect(page.getByRole('button', { name: 'Remove invoice.pdf' }).query()).toBeNull();
  });
});

describe('PromptInput in a form and with other people around', () => {
  it('empties on a form reset', async () => {
    await render(
      <Box defaultValue="">
        <></>
      </Box>,
    );
    await field().fill('Draft');
    paste(file('a.pdf', 'application/pdf'));
    await expect.element(page.getByRole('button', { name: 'Remove a.pdf' })).toBeVisible();
    (document.querySelector('form') as HTMLFormElement).reset();
    await expect.element(field()).toHaveValue('');
    await expect.poll(() => page.getByRole('button', { name: 'Remove a.pdf' }).query()).toBeNull();
    await expect.element(page.getByRole('button', { name: 'Send' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('takes the same file twice', async () => {
    const error = vi.spyOn(console, 'error');
    await render(<Box />);
    const twin = () => new File(['x'], 'image.png', { type: 'image/png', lastModified: 1 });
    paste(twin());
    paste(twin());
    await expect.poll(() => page.getByRole('button', { name: 'Remove image.png' }).elements().length).toBe(2);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('keeps taking dropped files when the app listens too', async () => {
    const onDrop = vi.fn();
    await render(<Box onDrop={onDrop} onDragOver={() => {}} />);
    const form = document.querySelector('form') as HTMLFormElement;
    const data = new DataTransfer();
    data.items.add(file('drop.csv', 'text/csv'));
    form.dispatchEvent(new DragEvent('dragover', { dataTransfer: data, bubbles: true, cancelable: true }));
    form.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
    await expect.element(page.getByRole('button', { name: 'Remove drop.csv' })).toBeVisible();
    expect(onDrop).toHaveBeenCalledOnce();
  });

  it('keeps focus when the extra stop button leaves', async () => {
    function Example() {
      const [status, setStatus] = useState<ChatStatus>('streaming');
      return (
        <>
          <Box status={status} onQueue={() => {}} onStop={() => {}} defaultValue="later" />
          <button type="button" onClick={() => setStatus('ready')}>
            Finish
          </button>
        </>
      );
    }
    await render(<Example />);
    (page.getByRole('button', { name: 'Stop' }).element() as HTMLElement).focus();
    (page.getByRole('button', { name: 'Finish' }).element() as HTMLElement).click();
    await expect.element(page.getByRole('button', { name: 'Send' })).toHaveFocus();
  });
});

describe('PromptInput send button', () => {
  it('keeps one icon from send to stop, so the change can be seen', async () => {
    function Example() {
      const [status, setStatus] = useState<ChatStatus>('ready');
      return <Box status={status} onSubmit={() => setStatus('streaming')} onStop={() => setStatus('ready')} />;
    }
    await render(<Example />);
    const icon = document.querySelector('[data-slot=prompt-input-submit] svg');
    await field().fill('Hi');
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('button', { name: 'Stop' })).toBeVisible();
    expect(document.querySelector('[data-slot=prompt-input-submit] svg')).toBe(icon);
  });
});

describe('PromptInput with a draft the app keeps, when sending throws', () => {
  it('gives the text and files back once, not twice', async () => {
    function Example() {
      const [draft, setDraft] = useState('');
      const [files, setFiles] = useState<readonly File[]>([]);
      return (
        <Box
          value={draft}
          onValueChange={setDraft}
          files={files}
          onFilesChange={setFiles}
          onSubmit={() => {
            throw new Error('offline');
          }}
        />
      );
    }
    await render(<Example />);
    paste(file('a.pdf', 'application/pdf'));
    await field().fill('Important');
    await userEvent.keyboard('{Enter}');
    await expect.poll(problem).toBe('Not sent. Your message is back in the box.');
    await expect.element(field()).toHaveValue('Important');
    expect(page.getByRole('button', { name: 'Remove a.pdf' }).elements()).toHaveLength(1);
  });
});

describe('PromptInput menu', () => {
  it('is there at once, since it is opened by typing', async () => {
    await render(<Box menus={[{ trigger: '@', items: [{ value: 'maja' }] }]} />);
    await field().click();
    await userEvent.keyboard('@');
    await expect.element(page.getByRole('listbox')).toBeVisible();
    expect(document.querySelector('[data-slot=prompt-input-menu]')!.getAnimations()).toHaveLength(0);
  });
});
