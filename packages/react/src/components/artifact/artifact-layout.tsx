'use client';

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { useElementSize } from '../../hooks/use-element-size.ts';
import { defineLabels } from '../../lib/labels.ts';
import { glideFrom } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Dialog, DialogContent } from '../dialog/dialog.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { ArtifactContext, type ArtifactShell } from './artifact-context.ts';

/** Narrower than this there is no room for two, and the panel takes the screen. */
const SIDE_FROM = 640;
const LEAST = 30;
const MOST = 70;

const defaultLabels = defineLabels({ resize: 'Resize panel' });

export interface ArtifactLayoutProps extends ComponentProps<'div'> {
  /** Whether the panel shows. */
  open: boolean;
  /** Called when the panel asks to close: its button, Escape or, on a phone, a press outside. */
  onOpenChange: (open: boolean) => void;
  /** What goes in the panel, usually an `Artifact`. */
  panel: ReactNode;
  /**
   * The panel's share of the width, in percent, until someone resizes it.
   * @default 52
   */
  defaultSize?: number;
  /** Called with the new share after a resize, so it can be remembered. */
  onSizeChange?: (size: number) => void;
  /** Replaces the built-in texts. */
  labels?: Partial<typeof defaultLabels>;
}

/**
 * A chat, or anything else, with a panel that parts from it. Give it a height.
 * On a narrow screen the panel opens full screen instead.
 */
function ArtifactLayout({
  open,
  onOpenChange,
  panel,
  defaultSize = 52,
  onSizeChange,
  labels: own,
  className,
  children,
  style,
  ref,
  ...props
}: ArtifactLayoutProps) {
  const labels = useLabels('artifact-layout', defaultLabels, own);
  const root = useRef<HTMLDivElement>(null);
  const both = useMemo(() => mergeRefs(root, ref), [ref]);
  const main = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const { width } = useElementSize(root);
  const narrow = width > 0 && width < SIDE_FROM;
  const [size, setSize] = useState(defaultSize);
  const [present, setPresent] = useState(open);
  if (open && !present) setPresent(true);
  const leaving = present && !open;

  // Where the chat stood, so that it can move from there once, instead of jumping.
  const place = useRef<number>(undefined);
  // The offset, not the box on screen: a move that is still running must not count.
  const contentLeft = (): number | undefined => {
    const content = main.current?.firstElementChild;
    return content instanceof HTMLElement ? content.offsetLeft : undefined;
  };
  useEffect(() => {
    const element = main.current;
    if (!element) return;
    const remember = (): void => {
      place.current = contentLeft();
    };
    remember();
    const observer = new ResizeObserver(remember);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const was = useRef(open);
  const opener = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    if (was.current === open) return;
    was.current = open;
    if (narrow) return;
    const before = place.current;
    const after = contentLeft();
    // The whole column moves, not what is in it, so its own edges cut nothing off on the way.
    if (main.current && before !== undefined && after !== undefined) {
      glideFrom(main.current, { x: before - after }, { spring: 'settle' });
      place.current = after;
    }
    if (open) {
      opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      side.current?.focus({ preventScroll: true });
    } else {
      // Only if focus would be lost with the panel.
      const active = document.activeElement;
      if (active === document.body || side.current?.contains(active)) opener.current?.focus({ preventScroll: true });
    }
  }, [open, narrow]);

  // The panel stays until it has slid away.
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setPresent(false), narrow ? 0 : 220);
    return () => clearTimeout(timer);
  }, [leaving, narrow]);

  const modal = useMemo<ArtifactShell>(() => ({ close: () => onOpenChange(false), modal: true }), [onOpenChange]);
  const beside = useMemo<ArtifactShell>(() => ({ close: () => onOpenChange(false), modal: false }), [onOpenChange]);

  const resize = (next: number): void => {
    const clamped = Math.round(Math.min(MOST, Math.max(LEAST, next)));
    if (clamped === size) return;
    setSize(clamped);
    onSizeChange?.(clamped);
  };

  const drag = (event: PointerEvent<HTMLDivElement>): void => {
    const box = root.current?.getBoundingClientRect();
    if (!box || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const rtl = root.current!.matches(':dir(rtl)');
    resize(((rtl ? event.clientX - box.left : box.right - event.clientX) / box.width) * 100);
  };

  const keys = (event: KeyboardEvent<HTMLDivElement>): void => {
    // The arrow that points at the panel makes it smaller.
    const grow = root.current?.matches(':dir(rtl)') ? 'ArrowRight' : 'ArrowLeft';
    const shrink = grow === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
    const next =
      event.key === grow ? size + 4 : event.key === shrink ? size - 4 : event.key === 'Home' ? LEAST : event.key === 'End' ? MOST : undefined;
    if (next === undefined) return;
    event.preventDefault();
    resize(next);
  };

  return (
    <div
      ref={both}
      data-slot="artifact-layout"
      data-open={open || undefined}
      className={cn('@container relative flex h-full min-h-0 w-full min-w-0 overflow-clip', className)}
      style={{ '--artifact-size': `${size}%`, ...style } as CSSProperties}
      {...props}
    >
      <div ref={main} data-slot="artifact-layout-main" className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        {children}
      </div>
      {present && !narrow ? (
        <div
          data-slot="artifact-layout-side"
          data-leaving={leaving || undefined}
          inert={leaving}
          // From anywhere in it, the resize handle included.
          onKeyDown={(event) => {
            if (event.key !== 'Escape' || event.defaultPrevented) return;
            event.stopPropagation();
            onOpenChange(false);
          }}
          className={cn(
            'flex min-h-0 w-(--artifact-size) shrink-0 @max-[40rem]:hidden',
            '[transition:translate_var(--spring-settle),opacity_160ms_ease] starting:translate-x-full starting:opacity-0 rtl:starting:-translate-x-full',
            // Out of the row at once, so the chat has its room while the panel is still on its way out.
            'data-leaving:absolute data-leaving:inset-y-0 data-leaving:inset-e-0 data-leaving:translate-x-full data-leaving:opacity-0 data-leaving:[transition:translate_200ms_var(--ease-drawer),opacity_180ms_ease] rtl:data-leaving:-translate-x-full',
            'motion-reduce:translate-none! motion-reduce:[transition:opacity_160ms_ease]',
          )}
        >
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label={labels.resize}
            aria-valuemin={LEAST}
            aria-valuemax={MOST}
            aria-valuenow={size}
            tabIndex={0}
            data-slot="artifact-layout-handle"
            onKeyDown={keys}
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={drag}
            onDoubleClick={() => resize(defaultSize)}
            className="group/handle sn-focus-inset relative flex w-3 shrink-0 cursor-col-resize touch-none items-center justify-center rounded-md"
          >
            <span className="h-8 w-1 rounded-full bg-input transition-[scale,background-color] duration-150 group-hover/handle:bg-foreground group-active/handle:scale-x-150 group-active/handle:scale-y-150 group-active/handle:bg-foreground forced-colors:bg-[CanvasText]" />
          </div>
          <div
            ref={side}
            tabIndex={-1}
            className="sn-focus-inset flex min-h-0 min-w-0 flex-1 flex-col rounded-xl"
          >
            <ArtifactContext value={beside}>{panel}</ArtifactContext>
          </div>
        </div>
      ) : null}
      {narrow ? (
        <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
          <DialogContent size="full" showClose={false} className="overflow-hidden p-0">
            <ArtifactContext value={modal}>{panel}</ArtifactContext>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}

export { ArtifactLayout };
