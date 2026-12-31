'use client';

import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-hoop-burst{position:relative;isolation:isolate;border-radius:16px;background:var(--sp-card)}
.sp-hoop-burst-view{position:relative;height:100%;border-radius:inherit;overflow:clip}
.sp-hoop-burst-flaps{position:absolute;inset:0;z-index:1;perspective:900px;pointer-events:none}
.sp-hoop-burst-flap{position:absolute;inset:0;transform-style:preserve-3d;backface-visibility:hidden}
.sp-hoop-burst-flap>*{height:100%;border-radius:16px;background:var(--sp-card);overflow:clip}
@media (forced-colors:active){.sp-hoop-burst{border:1px solid}}
`;

export interface HoopBurstProps extends ComponentProps<'div'> {
  /** What tells one view from the next. When it changes, the new view comes through the old one. */
  view: string;
  children: ReactNode;
}

/** Eight flaps: where each is hinged, and its corners in percent. The tear is not quite straight, as in paper. */
const FLAPS = [
  { hinge: '50% 0', turn: 'rotateX', way: 1, shape: '0 0,52% 0,51% 27%,50% 50%,23% 27%' },
  { hinge: '50% 0', turn: 'rotateX', way: 1, shape: '52% 0,100% 0,74% 24%,50% 50%,51% 27%' },
  { hinge: '100% 50%', turn: 'rotateY', way: 1, shape: '100% 0,100% 47%,76% 51%,50% 50%,74% 24%' },
  { hinge: '100% 50%', turn: 'rotateY', way: 1, shape: '100% 47%,100% 100%,77% 73%,50% 50%,76% 51%' },
  { hinge: '50% 100%', turn: 'rotateX', way: -1, shape: '100% 100%,49% 100%,48% 74%,50% 50%,77% 73%' },
  { hinge: '50% 100%', turn: 'rotateX', way: -1, shape: '49% 100%,0 100%,26% 77%,50% 50%,48% 74%' },
  { hinge: '0 50%', turn: 'rotateY', way: -1, shape: '0 100%,0 52%,25% 49%,50% 50%,26% 77%' },
  { hinge: '0 50%', turn: 'rotateY', way: -1, shape: '0 52%,0 0,23% 27%,50% 50%,25% 49%' },
] as const;

/** The next view leaps through the old one like a circus dog through a paper hoop: the paper bulges, splits into a star, and its flaps fold back out of the frame. */
export function HoopBurst({ view, children, className, ...props }: HoopBurstProps) {
  const root = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const paper = useRef<{ view: string; copy: HTMLElement } | null>(null);

  useLayoutEffect(() => {
    const element = front.current;
    if (!element || !root.current) return;
    const old = paper.current;
    // A picture of what is there now, for the next time it is torn.
    paper.current = { view, copy: element.cloneNode(true) as HTMLElement };
    if (!old || old.view === view) return;
    root.current.querySelector('.sp-hoop-burst-flaps')?.remove();
    const flaps = document.createElement('div');
    flaps.className = 'sp-hoop-burst-flaps';
    flaps.setAttribute('aria-hidden', 'true');
    flaps.inert = true;
    const running = FLAPS.map(({ hinge, turn, way, shape }, index) => {
      const flap = document.createElement('div');
      flap.className = 'sp-hoop-burst-flap';
      const side = old.copy.cloneNode(true) as HTMLElement;
      side.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      side.style.clipPath = `polygon(${shape})`;
      flap.append(side);
      flap.style.transformOrigin = hinge;
      flaps.append(flap);
      const at = (degrees: number, near = 0): string => `translateZ(${near}px) ${turn}(${way * degrees}deg)`;
      // First it bulges towards you, all at once. Then every flap goes at its own moment.
      return animate(flap, { transform: [at(0), at(-7, 16), at(-5, 12), at(74), at(112)], offset: [0, 0.2, 0.27, 0.7, 1], easing: ['ease-out', 'linear', 'cubic-bezier(.3,0,.9,.6)', 'ease-out'] }, { duration: 760 + ((index * 5) % 8) * 16, easing: 'linear', fill: 'forwards' });
    });
    root.current.append(flaps);
    // What comes through is still on its way when the paper opens.
    animate(element, { scale: ['0.86', '0.86', '1.03', '1'], offset: [0, 0.2, 0.62, 1] }, { duration: 820, easing: 'ease-out' });
    const clear = (): void => flaps.remove();
    void Promise.allSettled(running.map((run) => run?.finished)).then(clear);
    return clear;
  }, [view]);

  return (
    <>
      <Style name="hoop-burst">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-hoop-burst', className)}>
        <div ref={front} className="sp-hoop-burst-view">
          {children}
        </div>
      </div>
    </>
  );
}
