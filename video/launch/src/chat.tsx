import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';
import { Approval, ApprovalActions, ApprovalDetails, type ApprovalDecision } from '@snitt-ui/react/approval';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Message, MessageContent, type ChatStatus } from '@snitt-ui/react/message';
import { PromptInput, PromptInputSubmit, PromptInputTextarea, PromptInputToolbar } from '@snitt-ui/react/prompt-input';
import { ToolCallGroup, type ToolPart } from '@snitt-ui/react/tool-call';
import { aim, boxIn, camera, middle, type Look } from './camera.ts';
import { hand } from './hand.ts';
import { at, clamp, cue, ease, mix, share, type Scene } from './kit.ts';
import { CLOSE } from './shop.tsx';
import { caption, layer } from './words.ts';

/** A question is typed. The agent goes to work, and stops to ask before it sends anything. */
export const WALL = at(62);
const TEXT = 'Can Maja’s jacket ship today?';
const TYPE = at(50.9);
const PER = 0.041;
const SEND = at(54);
const APPROVE = at(59.75);
/** When the answer is there, the chat makes room for the words. */
const ASIDE = SEND + 1.42;

/** Seconds in the film. In a real chat they come from the tools. */
const STEPS = [
  {
    name: 'findOrder',
    title: 'Find order',
    input: { order: 'NL-1042' },
    output: { customer: 'Maja Lindqvist' },
    duration: 640,
    wait: 380,
  },
  {
    name: 'checkStock',
    title: 'Check stock',
    input: { product: 'Fjäll shell jacket' },
    output: { inStock: 4 },
    duration: 1200,
    wait: 380,
  },
  {
    name: 'draftEmail',
    title: 'Draft email',
    input: { to: 'maja@nordlund.example' },
    output: 'Your new jacket ships today.',
    duration: 1500,
    wait: 380,
  },
];

function Chat() {
  const [sent, setSent] = useState('');
  const [done, setDone] = useState(-1);
  const [decision, setDecision] = useState<ApprovalDecision | null>(null);
  const isWorking = Boolean(sent) && done < STEPS.length;
  useEffect(() => {
    if (!isWorking) return;
    const timer = setTimeout(() => setDone(done + 1), done < 0 ? 200 : STEPS[done]!.wait);
    return () => clearTimeout(timer);
  }, [done, isWorking]);
  const status: ChatStatus = isWorking ? 'streaming' : 'ready';
  const parts = STEPS.slice(0, done + 1).map(({ name, title, input, output, duration }, index): ToolPart => ({
    type: `tool-${name}`,
    toolCallId: name,
    title,
    input,
    state: index < done ? 'output-available' : 'input-available',
    output: index < done ? output : undefined,
    duration: index < done ? duration : undefined,
  }));
  return (
    <div className="chat-card">
      <AutoHeight className="-mx-2">
        {sent ? (
          <div className="grid gap-4 px-2 pb-5" data-thread="">
            <Message from="user">
              <MessageContent>{sent}</MessageContent>
            </Message>
            {done >= 0 ? <ToolCallGroup parts={parts} /> : null}
            {done >= STEPS.length ? (
              <>
                <Message from="assistant">
                  <MessageContent>Yes. Four in stock, and PostNord leaves at 14:00. I wrote Maja a reply.</MessageContent>
                </Message>
                <Approval title="Send the reply to Maja" decision={decision} onDecision={setDecision}>
                  <ApprovalDetails values={{ To: 'maja@nordlund.example', Subject: 'Your jacket ships today' }} />
                  <ApprovalActions approveLabel="Send email" askReason={false} />
                </Approval>
              </>
            ) : null}
          </div>
        ) : null}
      </AutoHeight>
      <PromptInput status={status} onSubmit={({ text }) => setSent(text)}>
        <PromptInputTextarea placeholder="" aria-label="Message" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}

export function chat(under: CanvasRenderingContext2D, top: CanvasRenderingContext2D, shopLayers: () => HTMLElement[]): Scene {
  const sky = layer('layer sky');
  const holder = layer('layer');
  const stage = layer('chat', holder);
  const caret = layer('typed', holder);
  const halves = [layer('layer half'), layer('layer half')];
  const words = [
    caption('It asks', ASIDE + 0.42, WALL - 0.1, 'beside beside-1', holder),
    caption('before it acts.', ASIDE + 0.62, WALL - 0.06, 'beside beside-2', holder),
  ];
  [sky, holder, ...halves].forEach((element) => (element.style.visibility = 'hidden'));
  void under;
  let root: Root | undefined;
  let looks: Look[] = [];
  let typed = 0;
  let height = 0;
  let low = 0;
  let goal: number | undefined;
  let lastT = 0;
  let from: { x: number; y: number; w: number; h: number };
  const find = (selector: string): HTMLElement | null => stage.querySelector<HTMLElement>(selector);
  const button = (name: string): HTMLElement | null =>
    [...stage.querySelectorAll<HTMLElement>('button')].find((element) =>
      (element.getAttribute('aria-label') ?? element.textContent ?? '').trim().startsWith(name),
    ) ?? null;
  const click = (element: HTMLElement | null): void => {
    element?.animate({ scale: ['1', '.93', '1'] }, { duration: 260, easing: 'ease-out' });
    element?.click();
  };
  const point = hand(
    [
      {
        t: SEND,
        way: 0.5,
        spot: () => middle(find('form button[type="submit"], form button:last-of-type'), 0.5, 0.6),
        act: () => click(find('form button[type="submit"], form button:last-of-type')),
      },
      { t: SEND + 0.95, way: 0.6, press: false, spot: () => [1650, 930] },
      {
        t: APPROVE,
        way: 0.7,
        spot: () => middle(button('Send email')),
        act: () => click(button('Send email')),
      },
    ],
    [1700, 1240],
    [1500, 1260],
    APPROVE + 0.4,
  );
  cue(CLOSE, 'bigcut', { gain: 1 });
  cue(CLOSE + 0.1, 'whoosh', { gain: -6, long: 0.5 });
  [...TEXT].forEach(
    (letter, index) =>
      letter !== ' ' &&
      cue(TYPE + index * PER, 'key', {
        gain: -5 - (index % 3) * 1.5,
        pitch: 0.92 + ((index * 7) % 5) * 0.04,
      }),
  );
  cue(SEND + 0.08, 'send', { gain: -3 });
  [0, 1, 2].forEach((n) => cue(SEND + 0.27 + (n + 1) * 0.38, 'tick', { gain: -4, pitch: 1 + n * 0.16 }));
  cue(SEND + 1.46, 'pop', { gain: -5, pitch: 0.9 });
  cue(APPROVE + 0.16, 'chime', { gain: -2 });

  const mirror = document.createElement('span');
  Object.assign(mirror.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre' });

  return {
    from: CLOSE,
    to: WALL,
    live: true,
    async show(isOn) {
      [sky, holder, ...halves].forEach((element) => (element.style.visibility = isOn ? 'visible' : 'hidden'));
      if (!isOn) {
        words.forEach((draw) => draw(-1));
        root?.unmount();
        stage.replaceChildren();
        halves.forEach((half) => half.replaceChildren());
        return;
      }
      // What was there falls apart in two. Both halves are copies of the last picture.
      for (const half of halves) {
        const copies = shopLayers().map((element) => element.cloneNode(true) as HTMLElement);
        copies.forEach((copy) => (copy.style.visibility = 'visible'));
        half.replaceChildren(...copies);
      }
      typed = 0;
      goal = undefined;
      stage.style.transform = 'none';
      root = createRoot(stage);
      flushSync(() => root!.render(<Chat />));
      await window.clock.to(window.clock.now + 1, true);
      const field = find('textarea')!;
      const look = getComputedStyle(field);
      Object.assign(mirror.style, { font: look.font, letterSpacing: look.letterSpacing });
      stage.append(mirror);
      mirror.textContent = 'Hj';
      const box = boxIn(stage, field);
      const start = {
        x: box.x - box.w / 2 + Number.parseFloat(look.paddingLeft),
        y: box.y - box.h / 2 + Number.parseFloat(look.paddingTop),
      };
      const line = Number.parseFloat(look.lineHeight) || 24;
      from = { x: start.x, y: start.y + line / 2, w: 0, h: line };
      mirror.textContent = TEXT;
      const whole = mirror.offsetWidth;
      const card = boxIn(stage, find('.chat-card'));
      height = card.h / 2;
      lastT = CLOSE;
      looks = [
        { t: 0, x: from.x, y: from.y, zoom: 6.4 },
        {
          t: TYPE + TEXT.length * PER + 0.1,
          x: from.x + whole * 0.56,
          y: from.y,
          zoom: 5.1,
          way: TEXT.length * PER + 0.1,
          curve: ease.sine,
        },
        { t: SEND - 0.12, x: card.x, y: card.y, zoom: 2.5, way: 0.72 },
      ];
    },
    draw(t) {
      const field = find('textarea') as HTMLTextAreaElement | null;
      const count = Math.max(0, Math.min(TEXT.length, Math.floor((t - TYPE) / PER) + 1));
      if (field && t < SEND && count > typed) {
        typed = count;
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field, TEXT.slice(0, count));
        field.dispatchEvent(new Event('input', { bubbles: true }));
      }
      const card = find('.chat-card')!;
      const pull = share(t, SEND + 0.02, 1.1, ease.travel);
      const look = camera(t, looks);
      // Once it is sent the card grows, and the picture keeps its middle in the middle.
      const aside = share(t, ASIDE, 0.75, ease.travel);
      const zoom = Math.exp(mix(mix(Math.log(look.zoom), Math.log(2.25), pull), Math.log(1.92), aside));
      const ask = find('[data-slot="approval"]');
      if (ask) {
        const [box, own] = [ask.getBoundingClientRect(), stage.getBoundingClientRect()];
        const now = ((box.top + box.height / 2 - own.top) * stage.offsetWidth) / own.width;
        if (goal === undefined) low = goal = now;
        goal = now;
      }
      // It follows what changes, softly: the thread gets longer below and shorter above.
      const step = clamp((t - lastT) * 7);
      height += (card.offsetHeight / 2 - height) * step;
      if (goal !== undefined) low += (goal - 6 - low) * step;
      lastT = t;
      const y = mix(mix(look.y, height, pull), low, aside);
      aim(stage, { ...look, y, zoom: zoom * (1 + 0.012 * clamp((t - SEND) / 3)) }, [mix(960, 1286, aside), mix(540, 560, aside)]);

      // Until the camera moves away the card is as white as the page.
      const near = 1 - share(t, SEND - 0.82, 0.5, ease.sine);
      sky.style.opacity = String(1 - near);
      // On the wall it lies flat, so its shadow goes before that.
      card.style.boxShadow = `0 2.5rem 5rem rgb(13 40 110 / ${(0.24 * (1 - share(t, WALL - 0.34, 0.3, ease.sine))).toFixed(3)})`;
      // The knife leaves a line, and the line is the caret.
      const cut = share(t, CLOSE, 0.17, ease.out);
      const short = share(t, CLOSE + 0.24, 0.3, ease.travel);
      const box = stage.getBoundingClientRect();
      mirror.textContent = TEXT.slice(0, typed);
      const scale = box.width / stage.offsetWidth;
      const x = box.left + (from.x + (typed ? mirror.offsetWidth : 0) + 0.6) * scale;
      const tall = 1080 * (1 - short) + from.h * 0.86 * scale * short;
      const blink = typed || t < CLOSE + 0.5 ? 1 : Math.floor((t - CLOSE) / 0.27) % 2 ? 0 : 1;
      const cy = 540 * (1 - short) + (box.top + from.y * scale) * short;
      Object.assign(caret.style, {
        left: `${x - (scale * 1.5) / 2}px`,
        top: `${cy - (tall * cut) / 2}px`,
        height: `${tall * cut}px`,
        width: `${scale * 1.5}px`,
        visibility: t < SEND ? 'inherit' : 'hidden',
        opacity: String(blink),
      });
      const open = share(t, CLOSE + 0.1, 0.42, ease.travel);
      halves.forEach((half, index) => {
        half.style.visibility = open < 1 ? 'visible' : 'hidden';
        half.style.clipPath = index ? 'inset(0 0 0 960px)' : 'inset(0 960px 0 0)';
        half.style.translate = `${(index ? 1 : -1) * open * 980}px 0`;
      });
      words.forEach((draw) => draw(t));
      point(top, t);
    },
    blur: (t) =>
      (t > CLOSE + 0.08 && t < CLOSE + 0.6) ||
      (t > SEND - 0.75 && t < SEND - 0.2) ||
      (t > SEND + 0.25 && t < SEND + 0.85) ||
      (t > ASIDE + 0.1 && t < ASIDE + 0.68)
        ? 8
        : 2,
  };
}
