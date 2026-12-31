import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Message, MessageContent } from '../message/message.tsx';
import { Conversation, ConversationContent, ConversationScrollButton } from './conversation.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

interface Row {
  id: number;
  from: 'user' | 'assistant';
  text: string;
}

const seed = (count: number): Row[] =>
  Array.from({ length: count }, (_, index) => ({ id: index, from: 'assistant', text: `Row ${index}` }));

/** A thread driven by buttons, so every change is scripted. */
function Scripted({ count = 30, onReachStart }: { count?: number; onReachStart?: () => void }) {
  const [rows, setRows] = useState(() => seed(count));
  const push = (from: Row['from'], text: string): void =>
    setRows((all) => [...all, { id: (all.at(-1)?.id ?? 0) + 1, from, text }]);
  return (
    <div style={{ width: 400 }}>
      <button type="button" onClick={() => push('assistant', 'Reply')}>
        Reply
      </button>
      <button type="button" onClick={() => push('user', 'Question')}>
        Ask
      </button>
      <button
        type="button"
        onClick={() =>
          setRows((all) => all.map((row, index) => (index === all.length - 1 ? { ...row, text: `${row.text} ${'more words '.repeat(60)}` } : row)))
        }
      >
        Grow
      </button>
      <button
        type="button"
        onClick={() => setRows((all) => [...seed(5).map((row) => ({ ...row, id: -row.id - 1, text: `Old ${row.id}` })), ...all])}
      >
        Older
      </button>
      <Conversation style={{ height: 300 }}>
        <ConversationContent onReachStart={onReachStart}>
          {rows.map((row) => (
            <Message key={row.id} from={row.from}>
              <MessageContent>{row.text}</MessageContent>
            </Message>
          ))}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
    </div>
  );
}

const view = (): HTMLElement => document.querySelector('[data-slot=conversation-viewport]') as HTMLElement;
const gap = (): number => view().scrollHeight - view().clientHeight - view().scrollTop;
const press = (name: string): Promise<void> => page.getByRole('button', { name, exact: true }).click();
const jump = () => page.getByRole('button', { name: /Jump to the latest/ });
const hidden = (): boolean => document.querySelector('[data-slot=conversation-scroll-button]')!.hasAttribute('data-hidden');
const frame = (): Promise<unknown> => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

/** Waits for a scroll, and whatever it laid out, to come to rest. */
async function still(): Promise<number> {
  let before = -1;
  await expect
    .poll(async () => {
      await new Promise((resolve) => setTimeout(resolve, 80));
      const same = view().scrollTop === before;
      before = view().scrollTop;
      return same;
    })
    .toBe(true);
  return before;
}

/** Scrolls the way a wheel does: the intent first, then the movement. */
async function wheelUp(to: number): Promise<void> {
  view().dispatchEvent(new WheelEvent('wheel', { deltaY: -100 }));
  view().scrollTop = to;
  await expect.poll(hidden).toBe(false);
  await still();
  await frame();
}

describe('Conversation', () => {
  it('opens at the end and follows while the reader is there', async () => {
    await render(<Scripted />);
    await expect.poll(gap).toBeLessThan(2);
    await press('Reply');
    await press('Grow');
    await expect.poll(gap).toBeLessThan(2);
  });

  it('lets go as soon as the reader scrolls up, and counts what arrives', async () => {
    await render(<Scripted />);
    await expect.poll(gap).toBeLessThan(2);
    await wheelUp(100);
    const row = page.getByText('Row 4', { exact: true }).element();
    const before = row.getBoundingClientRect().top;
    await press('Reply');
    await press('Grow');
    await press('Reply');
    await frame();
    expect(Math.abs(row.getBoundingClientRect().top - before)).toBeLessThan(2);
    await expect.element(jump()).toHaveAccessibleName('Jump to the latest, 2 new messages');
  });

  it('tells you when it scrolls', async () => {
    const onScroll = vi.fn();
    await render(
      <Conversation style={{ height: 100 }}>
        <ConversationContent onScroll={onScroll}>
          <div style={{ height: 600 }}>Long</div>
        </ConversationContent>
      </Conversation>,
    );
    await still();
    onScroll.mockClear();
    view().scrollTop = 40;
    await expect.poll(() => onScroll.mock.calls.length).toBeGreaterThan(0);
  });

  it('says one new message in the singular', async () => {
    await render(<Scripted />);
    await expect.poll(gap).toBeLessThan(2);
    await wheelUp(100);
    await press('Reply');
    await expect.element(jump()).toHaveAccessibleName('Jump to the latest, 1 new message');
  });

  it('jumps back, follows again and keeps focus in the thread', async () => {
    await render(<Scripted />);
    await expect.poll(gap).toBeLessThan(2);
    await wheelUp(50);
    await jump().click();
    await expect.poll(gap).toBeLessThan(2);
    await expect.element(page.getByRole('group', { name: 'Conversation' })).toHaveFocus();
    await expect.poll(hidden).toBe(true);
    await press('Grow');
    await expect.poll(gap).toBeLessThan(2);
  });

  it('lets go on arrow keys', async () => {
    await render(<Scripted />);
    await expect.poll(gap).toBeLessThan(2);
    view().focus();
    await userEvent.keyboard('{PageUp}');
    await expect.poll(gap).toBeGreaterThan(100);
    const top = await still();
    await press('Grow');
    await frame();
    expect(Math.abs(view().scrollTop - top)).toBeLessThan(2);
  });

  it('holds still while text is selected', async () => {
    await render(<Scripted />);
    await expect.poll(gap).toBeLessThan(2);
    const text = page.getByText('Row 29', { exact: true }).element();
    document.getSelection()?.selectAllChildren(text);
    await new Promise((resolve) => setTimeout(resolve, 50));
    const top = view().scrollTop;
    await press('Reply');
    await frame();
    expect(Math.abs(view().scrollTop - top)).toBeLessThan(2);
    document.getSelection()?.removeAllRanges();
  });

  it('puts a new question near the top and lets the reply fill in under it', async () => {
    await render(<Scripted />);
    await expect.poll(gap).toBeLessThan(2);
    await wheelUp(0);
    await press('Ask');
    const top = (): number =>
      page.getByText('Question', { exact: true }).element().getBoundingClientRect().top - view().getBoundingClientRect().top;
    await expect.poll(top).toBeLessThan(90);
    await expect.poll(top).toBeGreaterThan(40);
    await press('Reply');
    await expect.poll(top).toBeLessThan(90);
    // Once the reply is taller than the view, the end is followed again.
    await press('Grow');
    await press('Grow');
    await expect.poll(gap).toBeLessThan(2);
  });

  it('does not move what you read when history is added above', async () => {
    const onReachStart = vi.fn();
    await render(<Scripted onReachStart={onReachStart} />);
    await expect.poll(gap).toBeLessThan(2);
    await wheelUp(0);
    await expect.poll(() => onReachStart.mock.calls.length).toBeGreaterThan(0);
    const row = page.getByText('Row 0', { exact: true }).element();
    const before = row.getBoundingClientRect().top;
    await press('Older');
    await expect.poll(() => view().scrollTop).toBeGreaterThan(100);
    expect(Math.abs(row.getBoundingClientRect().top - before)).toBeLessThan(2);
  });

  it('is a quiet log that says when it is busy', async () => {
    await render(
      <Conversation style={{ height: 200 }}>
        <ConversationContent busy />
      </Conversation>,
    );
    await expect.element(page.getByRole('log', { name: 'Conversation' })).toHaveAttribute('aria-busy', 'true');
    await expect.element(page.getByRole('log')).toHaveAttribute('aria-live', 'off');
  });

  it('stays quick with a thousand messages', async () => {
    await render(<Scripted count={1000} />);
    await expect.poll(gap).toBeLessThan(2);
    await press('Reply');
    await expect.poll(gap).toBeLessThan(2);
  });
});

describe('Conversation, what goes on around the thread', () => {
  function Thread({ field = false }: { field?: boolean }) {
    const [last, setLast] = useState({ id: 100, text: 'Draft reply' });
    const [asking, setAsking] = useState(true);
    const [rows, setRows] = useState(() => seed(30));
    return (
      <div style={{ width: 400 }}>
        <button type="button" onClick={() => setRows((all) => [...all, { id: all.length, from: 'assistant', text: 'Reply' }])}>
          Reply
        </button>
        <button type="button" onClick={() => setLast({ id: 101, text: 'Saved reply' })}>
          Swap
        </button>
        <Conversation style={{ height: 300 }}>
          <ConversationContent>
            {rows.map((row) => (
              <Message key={row.id} from={row.from}>
                <MessageContent>{row.text}</MessageContent>
              </Message>
            ))}
            {field ? <textarea aria-label="Note" defaultValue="one" /> : null}
            {asking ? (
              <button type="button" onClick={() => setAsking(false)}>
                Start here
              </button>
            ) : null}
            <Message key={last.id}>
              <MessageContent>{last.text}</MessageContent>
            </Message>
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>
      </div>
    );
  }

  it('keeps following when arrow keys move the caret in a field', async () => {
    await render(<Thread field />);
    await expect.poll(gap).toBeLessThan(2);
    await page.getByRole('textbox', { name: 'Note' }).click();
    await userEvent.keyboard('{ArrowUp}{Home}');
    await press('Reply');
    await expect.poll(gap).toBeLessThan(2);
  });

  it('does not pull a reader down when the newest message is replaced', async () => {
    await render(<Thread />);
    await expect.poll(gap).toBeLessThan(2);
    await wheelUp(100);
    const row = page.getByText('Row 4', { exact: true }).element();
    const before = row.getBoundingClientRect().top;
    await press('Swap');
    await expect.element(page.getByText('Saved reply')).toBeInTheDocument();
    await frame();
    expect(Math.abs(row.getBoundingClientRect().top - before)).toBeLessThan(2);
    expect(hidden()).toBe(false);
    await expect.element(jump()).toHaveAccessibleName('Jump to the latest');
  });

  it('takes the focus when something in the thread that had it goes away', async () => {
    await render(<Thread />);
    await page.getByRole('button', { name: 'Start here' }).click();
    await expect.element(page.getByRole('group', { name: 'Conversation' })).toHaveFocus();
  });

  it('takes the focus when the jump button leaves on its own', async () => {
    await render(<Thread />);
    await expect.poll(gap).toBeLessThan(2);
    await wheelUp(50);
    (jump().element() as HTMLElement).focus();
    view().scrollTop = view().scrollHeight;
    await expect.poll(hidden).toBe(true);
    await expect.element(page.getByRole('group', { name: 'Conversation' })).toHaveFocus();
  });
});

describe('Conversation with something above the first message', () => {
  function Thread() {
    const [rows, setRows] = useState(() => seed(30));
    return (
      <div style={{ width: 400 }}>
        <button type="button" onClick={() => setRows((all) => [...seed(5).map((row) => ({ ...row, id: -row.id - 1, text: `Old ${row.id}` })), ...all])}>
          Older
        </button>
        <Conversation style={{ height: 300 }}>
          <ConversationContent>
            <div key="older">Loading older messages</div>
            {rows.map((row) => (
              <Message key={row.id} from={row.from}>
                <MessageContent>{row.text}</MessageContent>
              </Message>
            ))}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>
      </div>
    );
  }

  it('holds the message being read still, not the row above it', async () => {
    await render(<Thread />);
    await expect.poll(gap).toBeLessThan(2);
    await wheelUp(0);
    const row = page.getByText('Row 0', { exact: true }).element();
    const before = row.getBoundingClientRect().top;
    await press('Older');
    await expect.poll(() => view().scrollTop).toBeGreaterThan(100);
    expect(Math.abs(row.getBoundingClientRect().top - before)).toBeLessThan(2);
  });
});
