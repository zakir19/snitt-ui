import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Conversation, ConversationContent } from '../conversation/conversation.tsx';
import {
  isToolPart,
  Message,
  MessageAction,
  MessageActions,
  MessageBranch,
  MessageContent,
  MessageEditor,
  MessageGroup,
  messageText,
  toolName,
  type ChatMessage,
  type MessageStatus,
} from './message.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const spoken = (): string =>
  [...document.querySelectorAll('[data-snitt-announcer]')].map((node) => node.textContent).join('|');

describe('message parts', () => {
  it('reads text and tool names from parts shaped like the AI SDK ones', () => {
    const message: ChatMessage = {
      id: '1',
      role: 'assistant',
      parts: [
        { type: 'step-start' },
        { type: 'text', text: 'One', state: 'done' },
        { type: 'tool-findOrder', toolCallId: 'a', state: 'input-streaming' },
        { type: 'text', text: 'Two' },
      ],
    };
    expect(messageText(message)).toBe('One\n\nTwo');
    expect(message.parts.filter(isToolPart).map(toolName)).toEqual(['findOrder']);
  });
});

describe('Message', () => {
  it('is an article named after its writer', async () => {
    await render(
      <>
        <Message from="user">
          <MessageContent>Hej</MessageContent>
        </Message>
        <Message name="Noor Haddad">
          <MessageContent>Hello</MessageContent>
        </Message>
      </>,
    );
    await expect.element(page.getByRole('article', { name: 'You' })).toHaveTextContent('Hej');
    await expect.element(page.getByRole('article', { name: 'Noor Haddad' })).toHaveTextContent('Hello');
  });

  it('says when sending failed and lets you try again without losing focus', async () => {
    const onRetry = vi.fn();
    await render(
      <Message from="user" status="failed" error="You are offline." onRetry={onRetry}>
        <MessageContent>Hej</MessageContent>
      </Message>,
    );
    await expect.element(page.getByText('Not sent. You are offline.')).toBeVisible();
    await page.getByRole('button', { name: 'Try again' }).click();
    expect(onRetry).toHaveBeenCalledOnce();
    await expect.element(page.getByRole('article')).toHaveFocus();
  });

  it('announces a reply once, when it is complete', async () => {
    function Example() {
      const [status, setStatus] = useState<MessageStatus>('streaming');
      const [text, setText] = useState('Order');
      return (
        <>
          <Message status={status}>
            <MessageContent>{text}</MessageContent>
          </Message>
          <button type="button" onClick={() => setText('Order 4821')}>
            More
          </button>
          <button type="button" onClick={() => setStatus('complete')}>
            Done
          </button>
        </>
      );
    }
    await render(<Example />);
    await expect.poll(spoken).toContain('Assistant is replying');
    await page.getByRole('button', { name: 'More' }).click();
    expect(spoken()).not.toContain('Order');
    await page.getByRole('button', { name: 'Done' }).click();
    await expect.poll(spoken).toContain('Assistant: Order 4821');
  });

  it('keeps hidden actions reachable by keyboard', async () => {
    await render(
      <>
        <Message>
          <MessageContent>Old</MessageContent>
          <MessageActions>
            <MessageAction label="Copy old">c</MessageAction>
          </MessageActions>
        </Message>
        <Message>
          <MessageContent>New</MessageContent>
        </Message>
      </>,
    );
    const group = document.querySelector('[data-slot=message-actions]') as HTMLElement;
    await expect.poll(() => getComputedStyle(group).opacity).toBe('0');
    await userEvent.tab();
    await expect.element(page.getByRole('button', { name: 'Copy old' })).toHaveFocus();
    await expect.poll(() => getComputedStyle(group).opacity).toBe('1');
  });

  it('marks a chosen action as pressed', async () => {
    function Example() {
      const [on, setOn] = useState(false);
      return (
        <MessageAction label="Good answer" pressed={on} onClick={() => setOn(!on)}>
          up
        </MessageAction>
      );
    }
    await render(<Example />);
    const button = page.getByRole('button', { name: 'Good answer' });
    await expect.element(button).toHaveAttribute('aria-pressed', 'false');
    await button.click();
    await expect.element(button).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('MessageBranch', () => {
  it('steps through versions, stops at the ends and keeps focus', async () => {
    const onIndexChange = vi.fn();
    await render(<MessageBranch count={2} onIndexChange={onIndexChange} />);
    const next = page.getByRole('button', { name: 'Next version' });
    await next.click();
    expect(onIndexChange).toHaveBeenCalledWith(1);
    await expect.element(next).toHaveAttribute('aria-disabled', 'true');
    await expect.element(next).toHaveFocus();
    await expect.element(page.getByRole('group', { name: 'Version 2 of 2' })).toBeVisible();
    await userEvent.keyboard('{Enter}');
    expect(onIndexChange).toHaveBeenCalledOnce();
  });

  it('is left out when there is one version', async () => {
    await render(<MessageBranch count={1} />);
    expect(page.getByRole('button').query()).toBeNull();
  });
});

describe('MessageEditor', () => {
  it('saves with Enter, keeps Shift Enter and composing, cancels with Escape', async () => {
    const onSave = vi.fn();
    const onCancel = vi.fn();
    await render(
      <Message from="user">
        <MessageEditor defaultValue="Hej" onSave={onSave} onCancel={onCancel} />
      </Message>,
    );
    const field = page.getByRole('textbox', { name: 'Edit message' });
    await expect.element(field).toHaveFocus();
    field.element().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true }));
    expect(onSave).not.toHaveBeenCalled();
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}Då');
    await expect.element(field).toHaveValue('Hej\nDå');
    await userEvent.keyboard('{Enter}');
    expect(onSave).toHaveBeenCalledWith('Hej\nDå');
    await userEvent.click(field);
    await userEvent.keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledOnce();
  });
});

describe('a reply that is not streamed', () => {
  function Chat({ inline = false }: { inline?: boolean }) {
    const [reply, setReply] = useState<MessageStatus>();
    const [, setTick] = useState(0);
    return (
      <>
        <button type="button" onClick={() => setReply(inline ? 'streaming' : 'complete')}>
          Answer
        </button>
        <button
          type="button"
          onClick={() => {
            setReply('complete');
            setTimeout(() => setTick(1), 30);
          }}
        >
          Finish
        </button>
        <Conversation style={{ height: 300 }}>
          <ConversationContent>
            <Message from="user">
              <MessageContent>Hej</MessageContent>
            </Message>
            {reply ? (
              <Message status={reply} labels={inline ? { assistant: 'Helper' } : undefined}>
                <MessageContent>Forty jackets</MessageContent>
              </Message>
            ) : null}
          </ConversationContent>
        </Conversation>
      </>
    );
  }

  it('is announced when it arrives whole', async () => {
    await render(<Chat />);
    await page.getByRole('button', { name: 'Answer' }).click();
    await expect.poll(spoken).toContain('Assistant: Forty jackets');
  });

  it('is still announced when the app renders again right after it is done', async () => {
    await render(<Chat inline />);
    await page.getByRole('button', { name: 'Answer' }).click();
    await page.getByRole('button', { name: 'Finish' }).click();
    await expect.poll(spoken).toContain('Helper: Forty jackets');
  });
});

describe('MessageBranch from outside', () => {
  it('still slides when the app keeps a ref to it', async () => {
    const ref = { current: null as HTMLDivElement | null };
    await render(
      <Message>
        <MessageContent>Answer</MessageContent>
        <MessageBranch ref={ref} count={2} />
      </Message>,
    );
    await page.getByRole('button', { name: 'Next version' }).click();
    expect(ref.current).not.toBeNull();
    expect(document.querySelector('[data-slot=message-content]')!.getAnimations().length).toBeGreaterThan(0);
  });

  it('never shows a version past the last one', async () => {
    await render(<MessageBranch count={2} index={5} />);
    await expect.element(page.getByRole('group', { name: 'Version 2 of 2' })).toBeVisible();
  });
});

describe('MessageEditor on a touch keyboard', () => {
  it('starts a new line on Enter, since there is no Shift', async () => {
    const real = window.matchMedia.bind(window);
    const coarse = vi
      .spyOn(window, 'matchMedia')
      .mockImplementation((query) => (query === '(pointer: coarse)' ? ({ matches: true } as MediaQueryList) : real(query)));
    const onSave = vi.fn();
    await render(<MessageEditor defaultValue="Hej" onSave={onSave} onCancel={() => {}} />);
    await expect.element(page.getByRole('textbox')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onSave).not.toHaveBeenCalled();
    await expect.element(page.getByRole('textbox')).toHaveValue('Hej\n');
    coarse.mockRestore();
  });
});

describe('Message in a chat that is running', () => {
  function Chat() {
    const [step, setStep] = useState(0);
    return (
      <>
        <button type="button" onClick={() => setStep(step + 1)}>
          Next
        </button>
        <Conversation style={{ height: 300 }}>
          <ConversationContent>
            <Message>
              <MessageContent>Ask away</MessageContent>
            </Message>
            {step > 0 ? (
              <>
                <Message from="user">
                  <MessageContent>Stock?</MessageContent>
                </Message>
                <Message status={step > 1 ? 'failed' : 'streaming'} error="The connection dropped.">
                  <MessageContent>Forty</MessageContent>
                </Message>
              </>
            ) : null}
          </ConversationContent>
        </Conversation>
      </>
    );
  }

  it('lifts your message when the reply is added with it, and says why the reply failed', async () => {
    await render(<Chat />);
    const next = page.getByRole('button', { name: 'Next' });
    await next.click();
    const mine = page.getByRole('article', { name: 'You' }).element();
    expect(mine.getAnimations().length).toBeGreaterThan(0);
    await next.click();
    await expect.poll(spoken).toContain('Not sent. The connection dropped.');
  });
});

describe('MessageGroup right to left', () => {
  it('cuts the corners on the side the bubbles line up on', async () => {
    await render(
      <div dir="rtl">
        {(['assistant', 'user'] as const).map((from) => (
          <MessageGroup key={from} from={from}>
            <Message from={from}>
              <MessageContent variant="bubble">{`First ${from}`}</MessageContent>
            </Message>
            <Message from={from}>
              <MessageContent variant="bubble">{`Second ${from}`}</MessageContent>
            </Message>
          </MessageGroup>
        ))}
      </div>,
    );
    const corners = (text: string): string[] => {
      const style = getComputedStyle(page.getByText(text).element());
      return [style.borderTopLeftRadius, style.borderTopRightRadius];
    };
    // Replies are on the right of a right to left page, yours on the left.
    const [left, right] = corners('Second assistant');
    expect(Number.parseFloat(right!)).toBeLessThan(Number.parseFloat(left!));
    const [mineLeft, mineRight] = corners('Second user');
    expect(Number.parseFloat(mineLeft!)).toBeLessThan(Number.parseFloat(mineRight!));
  });
});
