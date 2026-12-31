'use client';

import { useEffect, useEffectEvent, useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const css = `
.sp-two-hand-delete{display:grid;grid-template-columns:72px 1fr 72px;align-items:center;width:min(100%,312px);min-height:104px;padding:0 6px;border-radius:18px;background:var(--sp-card);box-shadow:inset 0 0 0 1px var(--sp-line);border:1px solid transparent}
.sp-two-hand-delete-end{position:relative;display:grid;justify-items:center;width:72px;height:92px;border-radius:14px}
.sp-two-hand-delete-lamp{position:absolute;top:8px;width:12px;height:12px;border-radius:50%;background:var(--sp-soft);border:1.5px solid var(--sp-edge);transition:background-color 100ms,border-color 100ms,box-shadow 100ms}
.sp-two-hand-delete-bore{position:absolute;bottom:10px;width:60px;height:24px;border-radius:50%;background:var(--sp-soft);border:1.5px solid var(--sp-edge)}
.sp-two-hand-delete-shaft{position:absolute;bottom:22px;width:56px;height:36px;overflow:clip;clip-path:inset(-20px 0 0 0 round 0 0 28px 28px / 0 0 10px 10px)}
.sp-two-hand-delete-piston{position:absolute;inset-inline:6px;bottom:0;height:30px;border-radius:0 0 22px 22px / 0 0 8px 8px;background:linear-gradient(90deg,var(--sp-edge),var(--sp-soft) 35%,var(--sp-edge));transition:translate var(--sp-loose)}
.sp-two-hand-delete-cap{position:absolute;inset-inline:-6px;top:-18px;height:30px;border-radius:50% 50% 12px 12px/90% 90% 7px 7px;background:var(--sp-ink);box-shadow:inset 0 -6px 0 rgb(128 128 128/.35),inset 0 3px 0 rgb(255 255 255/.18);transition:background-color 120ms}
.sp-two-hand-delete-end:hover .sp-two-hand-delete-cap{background:color-mix(in oklab,var(--sp-ink) 85%,var(--sp-bad))}
.sp-two-hand-delete-end:active .sp-two-hand-delete-piston{translate:0 6px}
.sp-two-hand-delete-end[aria-pressed=true] .sp-two-hand-delete-piston,.sp-two-hand-delete[data-done] .sp-two-hand-delete-piston{translate:0 20px;transition:translate var(--sp-press)}
.sp-two-hand-delete-end[aria-pressed=true] .sp-two-hand-delete-cap,.sp-two-hand-delete[data-done] .sp-two-hand-delete-cap{background:var(--sp-bad)}
.sp-two-hand-delete-end[aria-pressed=true] .sp-two-hand-delete-lamp,.sp-two-hand-delete[data-done] .sp-two-hand-delete-lamp{background:var(--sp-bad);border-color:var(--sp-bad);box-shadow:0 0 0 4px color-mix(in oklab,var(--sp-bad) 25%,transparent)}
.sp-two-hand-delete-middle{display:grid;justify-items:center;gap:6px;min-width:0;padding:0 4px;text-align:center}
.sp-two-hand-delete-words{font-size:16px;font-weight:700;line-height:1.25;overflow-wrap:anywhere}
.sp-two-hand-delete[data-done] .sp-two-hand-delete-words{animation:sp-two-hand-delete-thud var(--sp-pop)}
.sp-two-hand-delete-note{font-size:12px;line-height:16px;color:var(--sp-quiet)}
.sp-two-hand-delete-fuse{position:relative;width:100%;max-width:104px;height:4px;border-radius:2px;background:var(--sp-soft);overflow:clip}
.sp-two-hand-delete-fuse::after{content:'';position:absolute;inset:0;background:var(--sp-bad);scale:0 1}
.sp-two-hand-delete[data-armed] .sp-two-hand-delete-fuse::after{animation:sp-two-hand-delete-burn var(--window) linear both}
.sp-two-hand-delete-undo{min-height:32px;padding:0 14px;border-radius:8px;box-shadow:inset 0 0 0 1.5px var(--sp-edge);border:1px solid transparent;font-size:14px;font-weight:600}
@keyframes sp-two-hand-delete-burn{from{scale:1 1}to{scale:0 1}}
@keyframes sp-two-hand-delete-thud{from{scale:1.18;translate:0 -6px}}
@media (prefers-reduced-motion:reduce){.sp-two-hand-delete-piston{transition:none!important}.sp-two-hand-delete[data-done] .sp-two-hand-delete-words{animation:none}}
@media (forced-colors:active){.sp-two-hand-delete,.sp-two-hand-delete-undo{border-color:ButtonText}.sp-two-hand-delete-cap{background:ButtonText}.sp-two-hand-delete-end[aria-pressed=true] :is(.sp-two-hand-delete-cap,.sp-two-hand-delete-lamp){background:Highlight}}
`;

export interface TwoHandDeleteProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What gets deleted, such as “Delete 12 drafts”. */
  children: ReactNode;
  /** How long the first end stays down, in milliseconds. */
  window?: number;
  /** What the middle says once it is gone. */
  done?: string;
  /** Called when both ends have been pressed in time. */
  onDelete?: () => void;
  /** Called when the delete is taken back. */
  onUndo?: () => void;
}

/**
 * Delete with a press brake's rule: both hands. The first end stays sunk with
 * its lamp lit while a fuse runs, and pops back up unless the other follows.
 */
export function TwoHandDelete({ children, window: wait = 2000, done = 'Deleted', onDelete, onUndo, className, style, ...props }: TwoHandDeleteProps) {
  const [down, setDown] = useState<0 | 1 | null>(null);
  const [gone, setGone] = useState(false);
  const armed = down !== null && !gone;

  const release = useEffectEvent(() => setDown(null));
  useEffect(() => {
    if (!armed) return;
    const timer = setTimeout(release, wait);
    return () => clearTimeout(timer);
  }, [armed, down, wait]);

  const press = (end: 0 | 1): void => {
    if (gone) return;
    if (down === null || down === end) setDown(end);
    else {
      setGone(true);
      onDelete?.();
    }
  };

  const end = (side: 0 | 1) => (
    <button type="button" className="sp-two-hand-delete-end" aria-pressed={gone || down === side} aria-disabled={gone} aria-label={side ? 'Second hand' : 'First hand'} onClick={() => press(side)}>
      <span className="sp-two-hand-delete-lamp" />
      <span className="sp-two-hand-delete-bore" />
      <span className="sp-two-hand-delete-shaft">
        <span className="sp-two-hand-delete-piston">
          <span className="sp-two-hand-delete-cap" />
        </span>
      </span>
    </button>
  );

  return (
    <>
      <Style name="two-hand-delete">{css}</Style>
      <div role="group" {...props} className={classes('sp sp-two-hand-delete', className)} data-armed={armed || undefined} data-done={gone || undefined} style={{ ...style, ...vars({ '--window': `${wait}ms` }) }}>
        {end(0)}
        <span className="sp-two-hand-delete-middle">
          <span className="sp-two-hand-delete-words">{gone ? done : children}</span>
          {gone ? (
            <button
              type="button"
              className="sp-two-hand-delete-undo"
              onClick={() => {
                setGone(false);
                setDown(null);
                onUndo?.();
              }}
            >
              Undo
            </button>
          ) : (
            <>
              <span className="sp-two-hand-delete-fuse" aria-hidden="true" key={down ?? 'idle'} />
              <span className="sp-two-hand-delete-note">{armed ? 'Now the other end' : 'Press both ends'}</span>
            </>
          )}
        </span>
        {end(1)}
        <span role="status" className="sp-sr">
          {gone ? done : armed ? 'Press the other end to delete' : ''}
        </span>
      </div>
    </>
  );
}
