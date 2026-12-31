import { afterAll, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { VoiceInput } from './voice-input.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const contexts: AudioContext[] = [];
const streams: MediaStream[] = [];

/** A microphone made of a tone, so levels and recordings are real. */
async function tone(volume = 0.5): Promise<MediaStream> {
  const context = new AudioContext();
  contexts.push(context);
  void context.resume();
  const source = context.createOscillator();
  const gain = context.createGain();
  gain.gain.value = volume;
  const out = context.createMediaStreamDestination();
  source.connect(gain).connect(out);
  source.start();
  streams.push(out.stream);
  return out.stream;
}

afterAll(async () => {
  await Promise.all(contexts.map((context) => context.close()));
});

const button = (name: string) => page.getByRole('button', { name, exact: true });
const root = () => document.querySelector<HTMLElement>('[data-slot=voice-input]')!;
const status = () => root().dataset.status;
const bars = () => [...document.querySelectorAll<HTMLElement>('[data-slot=voice-input-bars] > *')];
const height = (bar: HTMLElement) => Number(bar.style.scale.split(' ')[1] ?? bar.style.scale.split(' ')[0]);
const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent ?? '';
const ended = () => streams.at(-1)!.getTracks().every((track) => track.readyState === 'ended');

describe('VoiceInput', () => {
  it('listens, follows the level, and hands over the recording', async () => {
    let finish = (): void => undefined;
    const onAudio = vi.fn((_audio: Blob, _recording: { duration: number }) => new Promise<void>((resolve) => (finish = resolve)));
    const onStart = vi.fn();
    await render(<VoiceInput getStream={tone} onAudio={onAudio} onStart={onStart} />);
    await button('Start voice input').click();
    await expect.poll(status).toBe('listening');
    expect(onStart).toHaveBeenCalledWith(streams.at(-1));
    await expect.poll(said).toContain('Listening');
    await expect.poll(() => height(bars()[4]!)).toBeGreaterThan(0.6);
    await button('Stop voice input').click();
    await expect.poll(() => onAudio.mock.calls.length).toBe(1);
    expect(onAudio.mock.calls[0]![0].size).toBeGreaterThan(0);
    expect(onAudio.mock.calls[0]![1].duration).toBeGreaterThan(0);
    expect(status()).toBe('processing');
    expect(ended()).toBe(true);
    finish();
    await expect.poll(status).toBe('idle');
  });

  it('stays flat in silence', async () => {
    await render(<VoiceInput getStream={() => tone(0)} />);
    await button('Start voice input').click();
    await expect.poll(() => bars()[4]?.style.scale).toBe('1 0.14');
  });

  it('cancels with Escape and with the button, keeping nothing', async () => {
    const onAudio = vi.fn();
    const onCancel = vi.fn();
    await render(<VoiceInput getStream={tone} onAudio={onAudio} onCancel={onCancel} />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.poll(status).toBe('listening');
    await userEvent.keyboard('{Escape}');
    await expect.poll(status).toBe('idle');
    expect(ended()).toBe(true);
    await userEvent.keyboard(' ');
    await expect.poll(status).toBe('listening');
    await button('Cancel voice input').click();
    await expect.poll(status).toBe('idle');
    expect(document.activeElement).toBe(button('Start voice input').element());
    await expect.poll(said).toContain('Voice input cancelled');
    expect(onCancel).toHaveBeenCalledTimes(2);
    expect(onAudio).not.toHaveBeenCalled();
  });

  it('stops when the button is let go after a long hold', async () => {
    const onStop = vi.fn();
    await render(<VoiceInput getStream={tone} onStop={onStop} />);
    const element = button('Start voice input').element() as HTMLElement;
    element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, pointerId: 1 }));
    await expect.poll(status).toBe('listening');
    const since = performance.now();
    await expect.poll(() => performance.now() - since, { timeout: 3000 }).toBeGreaterThan(600);
    element.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0, pointerId: 1 }));
    await expect.poll(status).toBe('idle');
    expect(onStop).toHaveBeenCalledOnce();
  });

  it('stops by itself at the longest length', async () => {
    const onStop = vi.fn();
    await render(<VoiceInput getStream={tone} maxSeconds={0.3} onStop={onStop} />);
    await button('Start voice input').click();
    await expect.poll(() => onStop.mock.calls.length, { timeout: 3000 }).toBe(1);
    expect(ended()).toBe(true);
  });

  it('lets go of a microphone that arrives after a cancel, and when it goes away', async () => {
    let give = (_stream: MediaStream): void => undefined;
    const screen = await render(<VoiceInput getStream={() => new Promise((resolve) => (give = resolve))} />);
    await button('Start voice input').click();
    await expect.element(page.getByText('Allow the microphone to continue.')).toBeVisible();
    await button('Cancel voice input').click();
    const late = await tone();
    give(late);
    await expect.poll(ended).toBe(true);
    expect(status()).toBe('idle');
    await button('Start voice input').click();
    const held = await tone();
    give(held);
    await expect.poll(status).toBe('listening');
    screen.unmount();
    await expect.poll(ended).toBe(true);
  });

  it.each([
    ['NotAllowedError', 'denied', /microphone is blocked/],
    ['NotFoundError', 'no-device', /No microphone was found/],
    ['AbortError', 'failed', /did not work/],
  ])('explains %s and can be tried again', async (name, state, message) => {
    await render(<VoiceInput getStream={() => Promise.reject(new DOMException('no', name))} />);
    await button('Start voice input').click();
    await expect.poll(status).toBe(state);
    await expect.element(page.getByRole('alert').filter({ hasText: message })).toBeVisible();
    await expect.element(button('Start voice input')).toBeEnabled();
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('says when the app could not use the audio', async () => {
    await render(<VoiceInput getStream={tone} onAudio={() => Promise.reject(new Error('down'))} />);
    await button('Start voice input').click();
    await expect.poll(status).toBe('listening');
    await button('Stop voice input').click();
    await expect.poll(status).toBe('failed');
  });

  it('shows the words from the app and has no violations while listening', async () => {
    await render(<VoiceInput getStream={tone} transcript="Hej Noor" />);
    await button('Start voice input').click();
    await expect.poll(status).toBe('listening');
    await expect.element(page.getByText('Hej Noor')).toBeVisible();
    for (const mode of ['light', 'dark']) {
      document.documentElement.className = mode;
      expect((await findViolations()).join('\n')).toBe('');
    }
  });
});
