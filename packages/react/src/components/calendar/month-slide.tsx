'use client';

import { Component, createRef, type ReactNode } from 'react';
import { motion, travel } from '../../lib/motion.ts';

/** How far a month comes from, in pixels. Far enough to show which way time went. */
const DISTANCE = 28;

interface Snapshot {
  ghost: HTMLElement;
  forward: boolean;
}

export interface MonthSlideProps {
  /** The first day on show, as year-month-day. A later one slides in from the future side. */
  at: string;
  children: ReactNode;
}

/**
 * Slides the days the way time goes. It takes a copy of the month that is
 * leaving just before React replaces it. A second click while it is still
 * moving carries on from where it is, speed and all.
 */
export class MonthSlide extends Component<MonthSlideProps> {
  private readonly box = createRef<HTMLDivElement>();
  private readonly content = createRef<HTMLDivElement>();

  override getSnapshotBeforeUpdate(previous: MonthSlideProps): Snapshot | null {
    const { current: content } = this.content;
    if (previous.at === this.props.at || !content) return null;
    // Keys move at once: someone paging with them is already on the next month.
    if (content.closest('[data-slot="calendar"]')?.querySelector('[data-focus-visible], button:focus-visible:not([data-slot="calendar-day"])')) return null;
    return { ghost: content.cloneNode(true) as HTMLElement, forward: this.props.at > previous.at };
  }

  override componentDidUpdate(previous: MonthSlideProps, _state: unknown, snapshot: Snapshot | null): void {
    const { current: box } = this.box;
    const { current: content } = this.content;
    if (previous.at === this.props.at || !box || !content) return;
    box.querySelectorAll(':scope > [data-ghost]').forEach((ghost) => ghost.remove());
    if (!snapshot) return;

    const { ghost, forward } = snapshot;
    const way = (forward ? 1 : -1) * (getComputedStyle(box).direction === 'rtl' ? -1 : 1);
    ghost.setAttribute('data-ghost', '');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.inert = true;
    ghost.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
    Object.assign(ghost.style, { position: 'absolute', insetBlockStart: '0', insetInline: '0', pointerEvents: 'none' });
    box.append(ghost);

    const leaving = motion(
      ghost,
      { opacity: [1, 0], translate: ['0px 0px', `${-way * DISTANCE}px 0px`] },
      { duration: 70, fill: 'forwards' },
    );
    const remove = (): void => ghost.remove();
    if (leaving) leaving.finished.then(remove, remove);
    else remove();

    travel(content, 'translate', [way * DISTANCE, 0], { spring: 'move' });
    // The new days wait a moment, so two sets of numbers are never read on top of each other.
    motion(content, { opacity: [0, 1] }, { duration: 150, delay: 40, fill: 'backwards' });
    const title = box.parentElement?.parentElement?.querySelector('[data-slot="calendar-title-text"]');
    if (title) motion(title, { opacity: [0, 1] }, { duration: 180 });
  }

  override render(): ReactNode {
    return (
      <div ref={this.box} data-slot="calendar-slide" className="relative -mx-1 overflow-x-clip px-1">
        <div ref={this.content}>{this.props.children}</div>
      </div>
    );
  }
}
