'use client';

import { Component, createRef, type ComponentProps, type ReactNode } from 'react';
import { glideFrom, motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';

export interface TextMorphProps extends Omit<ComponentProps<'span'>, 'children' | 'ref'> {
  /** The text. Letters it shares with the previous one move to their new place. */
  children: string;
}

interface Letter {
  key: string;
  text: string;
}

/** Arabic, Hebrew vowels, Indic and Southeast Asian scripts: their letters join, so they cannot move alone. */
const JOINED_SCRIPT = /[\u0590-\u08FF\u0900-\u0DFF\u0E00-\u0FFF\u1000-\u109F\u1780-\u17FF]/;
const LONGEST = 32;

/** The same letter keeps its key, so “Save” and “Saved” share four elements. */
function toLetters(text: string): Letter[] {
  if (text.length > LONGEST || JOINED_SCRIPT.test(text)) return [{ key: text, text }];
  const seen = new Map<string, number>();
  const segments = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text);
  return Array.from(segments, ({ segment }) => {
    const count = seen.get(segment) ?? 0;
    seen.set(segment, count + 1);
    return { key: `${segment}${count}`, text: segment };
  });
}

interface Snapshot {
  width: number;
  letters: Map<string, { left: number; ghost: HTMLElement }>;
}

/**
 * Turns one short text into another: shared letters slide over, the rest fade.
 * For labels that change with a state, such as “Save” to “Saved”.
 */
class TextMorph extends Component<TextMorphProps> {
  private readonly box = createRef<HTMLSpanElement>();
  private widening?: Animation;

  private letterElements(): HTMLElement[] {
    return [...(this.box.current?.querySelectorAll<HTMLElement>('[data-letter]:not([data-ghost])') ?? [])];
  }

  override getSnapshotBeforeUpdate(previous: TextMorphProps): Snapshot | null {
    const { current: box } = this.box;
    if (previous.children === this.props.children || !box) return null;
    return {
      width: box.offsetWidth,
      letters: new Map(
        this.letterElements().map((letter) => [
          letter.dataset.letter ?? '',
          { left: letter.offsetLeft, ghost: letter.cloneNode(true) as HTMLElement },
        ]),
      ),
    };
  }

  override componentDidUpdate(_props: TextMorphProps, _state: unknown, before: Snapshot | null): void {
    const { current: box } = this.box;
    if (!before || !box) return;
    // Letters are measured in the box the new text needs, not one still on its way there.
    this.widening?.cancel();

    for (const letter of this.letterElements()) {
      const key = letter.dataset.letter ?? '';
      const old = before.letters.get(key);
      before.letters.delete(key);
      if (old) glideFrom(letter, { x: old.left - letter.offsetLeft });
      else {
        motion(letter, { opacity: [0, 1], filter: ['blur(2px)', 'blur(0px)'] }, { duration: 200 });
        motion(letter, { translate: ['0 0.3em', '0 0'] }, { spring: 'pop' });
      }
    }
    for (const { left, ghost } of before.letters.values()) {
      ghost.setAttribute('data-ghost', '');
      ghost.style.position = 'absolute';
      ghost.style.left = `${left}px`;
      ghost.style.top = '0';
      box.append(ghost);
      const finish = (): void => ghost.remove();
      const animation = motion(ghost, { opacity: [1, 0], filter: ['blur(0px)', 'blur(2px)'] }, { duration: 110, fill: 'forwards' });
      if (animation) animation.finished.then(finish, finish);
      else finish();
    }
    const width = box.offsetWidth;
    if (width !== before.width) this.widening = motion(box, { width: [`${before.width}px`, `${width}px`] }, { spring: 'move' });
  }

  override render(): ReactNode {
    const { children, className, ...props } = this.props;
    return (
      <span data-slot="text-morph" className={cn('inline-block', className)} {...props}>
        <span className="sr-only">{children}</span>
        <span ref={this.box} aria-hidden="true" dir="auto" className="relative inline-block whitespace-pre text-start">
          {toLetters(children).map(({ key, text }) => (
            <span key={key} data-letter={key} className="inline-block whitespace-pre">
              {text}
            </span>
          ))}
        </span>
      </span>
    );
  }
}

export { TextMorph };
