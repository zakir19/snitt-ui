'use client';

import { Component, createRef, type ComponentProps, type ReactNode } from 'react';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';

export type SwapEffect = 'rise' | 'pop' | 'fade';

export interface SwapProps extends Omit<ComponentProps<'span'>, 'children' | 'ref'> {
  /** Changes when the content should be exchanged. Other updates happen in place. */
  value: string | number | boolean;
  /**
   * `rise` rolls text up like a counter. `pop` is for icons. `fade` is for
   * anything larger.
   * @default 'rise'
   */
  effect?: SwapEffect;
  /**
   * Which way `rise` moves. A number that goes down should roll down.
   * @default 'up'
   */
  direction?: 'up' | 'down';
  children?: ReactNode;
}

/**
 * The old content leaves as a copy of its last look, so React never keeps two
 * versions alive and changing again halfway simply starts one more exchange.
 */
function leave(ghost: HTMLElement, effect: SwapEffect, sign: number): void {
  const finish = (): void => ghost.remove();
  const animation = motion(
    ghost,
    {
      opacity: [1, 0],
      filter: ['blur(0px)', 'blur(3px)'],
      ...(effect === 'rise' ? { translate: ['0 0', `0 ${-0.55 * sign}em`] } : null),
      ...(effect === 'pop' ? { scale: ['1', '0.5'] } : null),
    },
    { duration: 130, fill: 'forwards' },
  );
  if (animation) animation.finished.then(finish, finish);
  else finish();
}

function enter(content: HTMLElement, effect: SwapEffect, sign: number): void {
  motion(content, { opacity: [0, 1], filter: ['blur(3px)', 'blur(0px)'] }, { duration: 180 });
  if (effect === 'rise') motion(content, { translate: [`0 ${0.55 * sign}em`, '0 0'] }, { spring: 'pop' });
  if (effect === 'pop') motion(content, { scale: ['0.5', '1'] }, { spring: 'loose' });
}

/** Exchanges one piece of content for another: a label, an icon, a number. */
class Swap extends Component<SwapProps> {
  private readonly box = createRef<HTMLSpanElement>();
  private readonly content = createRef<HTMLSpanElement>();
  private widening?: Animation;

  override getSnapshotBeforeUpdate(previous: SwapProps): { ghost: HTMLElement; width: number } | null {
    const { current: content } = this.content;
    const { current: box } = this.box;
    if (previous.value === this.props.value || !content || !box) return null;
    return { ghost: content.cloneNode(true) as HTMLElement, width: box.offsetWidth };
  }

  override componentDidUpdate(_props: SwapProps, _state: unknown, before: { ghost: HTMLElement; width: number } | null): void {
    const { current: content } = this.content;
    const { current: box } = this.box;
    if (!before || !content || !box) return;
    const { effect = 'rise', direction = 'up' } = this.props;
    const sign = direction === 'up' ? 1 : -1;
    const { ghost, width } = before;

    ghost.setAttribute('aria-hidden', 'true');
    ghost.setAttribute('data-ghost', '');
    ghost.inert = true;
    ghost.style.position = 'absolute';
    ghost.style.insetInlineStart = '0';
    ghost.style.insetBlockStart = '0';
    ghost.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
    box.append(ghost);
    leave(ghost, effect, sign);
    enter(content, effect, sign);

    // A width still on its way would be measured instead of the one the new content needs.
    this.widening?.cancel();
    const next = box.offsetWidth;
    if (next !== width) this.widening = motion(box, { width: [`${width}px`, `${next}px`] }, { spring: 'move' });
  }

  override render(): ReactNode {
    const { value: _value, effect: _effect, direction: _direction, className, children, ...props } = this.props;
    return (
      <span ref={this.box} data-slot="swap" className={cn('relative inline-flex', className)} {...props}>
        <span ref={this.content} className="inline-flex items-center gap-[inherit] whitespace-nowrap">
          {children}
        </span>
      </span>
    );
  }
}

export { Swap };
