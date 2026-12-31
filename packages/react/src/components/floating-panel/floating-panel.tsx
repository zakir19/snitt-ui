'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import {
  AppWindowIcon,
  ArrowDownLeftIcon,
  ArrowDownRightIcon,
  ArrowUpLeftIcon,
  ArrowUpRightIcon,
  GripVerticalIcon,
  MinusIcon,
  PanelBottomIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PanelTopIcon,
  SquareIcon,
  XIcon,
} from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { useMediaQuery } from '../../hooks/use-media-query.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { project, rubberBand, VelocityTracker } from '../../lib/gesture.ts';
import { isComposing } from '../../lib/keys.ts';
import { travel } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { buttonVariants } from '../button/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../dropdown-menu/dropdown-menu.tsx';
import { useDirection, useLabels } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';
import {
  clamp,
  cornersOf,
  dockFrame,
  edgeAt,
  frameOf,
  keepOnScreen,
  MARGIN,
  resolve,
  sizeWithin,
  type FloatingPanelDock,
  type FloatingPanelLayout,
  type Frame,
  type Screen,
} from './geometry.ts';

const defaultLabels = {
  move: 'Move panel',
  moveHelp: 'Arrow keys move it. Press towards an edge it already touches to dock it there.',
  resize: 'Resize panel',
  arrange: 'Arrange panel',
  minimize: 'Minimise panel',
  restore: 'Restore panel',
  close: 'Close panel',
  float: 'Float',
  dockLeft: 'Dock left',
  dockRight: 'Dock right',
  dockTop: 'Dock top',
  dockBottom: 'Dock bottom',
  topLeft: 'Move to top left',
  topRight: 'Move to top right',
  bottomLeft: 'Move to bottom left',
  bottomRight: 'Move to bottom right',
  dockedLeft: 'Docked left',
  dockedRight: 'Docked right',
  dockedTop: 'Docked top',
  dockedBottom: 'Docked bottom',
  floating: 'Floating',
};

export type FloatingPanelLabels = typeof defaultLabels;

const dockedLabel = { left: 'dockedLeft', right: 'dockedRight', top: 'dockedTop', bottom: 'dockedBottom' } as const;

interface PanelState {
  layout: FloatingPanelLayout | null;
  setLayout: (layout: FloatingPanelLayout) => void;
  minimized: boolean;
  setMinimized: (minimized: boolean) => void;
  minWidth: number;
  minHeight: number;
  popup: RefObject<HTMLDivElement | null>;
  trigger: RefObject<HTMLElement | null>;
  /** True while a pointer is dragging or resizing. */
  busy: RefObject<boolean>;
}

const PanelContext = createContext<PanelState | null>(null);

interface WindowState {
  labels: FloatingPanelLabels;
  compact: boolean;
  minimized: boolean;
  setMinimized: (minimized: boolean) => void;
  dock: FloatingPanelDock | null;
  /** Starts dragging from the header. */
  drag: (event: ReactPointerEvent<HTMLElement>) => void;
  nudge: (event: ReactKeyboardEvent<HTMLElement>) => void;
  place: (target: Place, byKeys: boolean) => void;
}

type Place = FloatingPanelDock | 'float' | 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight';

const WindowContext = createContext<WindowState | null>(null);

function usePanel(): PanelState {
  const state = use(PanelContext);
  if (!state) throw new Error('This part belongs inside <FloatingPanel>.');
  return state;
}

function useWindow(): WindowState {
  const state = use(WindowContext);
  if (!state) throw new Error('This part belongs inside <FloatingPanelContent>.');
  return state;
}

interface Saved {
  layout?: FloatingPanelLayout;
  minimized?: boolean;
}

/** Storage can be blocked or full. Then the panel is simply not remembered. */
function readSaved(key: string): Saved | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(key) ?? 'null') as Saved | null;
    const { layout } = saved ?? {};
    const sound = !layout || [layout.x, layout.y, layout.width, layout.height].every(Number.isFinite);
    return saved && sound ? saved : null;
  } catch {
    return null;
  }
}

function writeSaved(key: string, saved: Saved): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(saved));
  } catch {
    // Nothing to do: the next visit starts in the default place.
  }
}

export interface FloatingPanelProps extends Pick<DialogPrimitive.Root.Props, 'children' | 'open' | 'defaultOpen' | 'onOpenChange'> {
  /** Where the panel is and how large. Use it with `onLayoutChange` to control it. */
  layout?: FloatingPanelLayout;
  /** Where it starts. Anything left out is filled in: the far bottom corner, 320 by 360. */
  defaultLayout?: Partial<FloatingPanelLayout>;
  /** Called after a move, a resize or a dock, never during one. */
  onLayoutChange?: (layout: FloatingPanelLayout) => void;
  /** Whether only the header shows. */
  minimized?: boolean;
  /**
   * Whether it starts as only its header.
   * @default false
   */
  defaultMinimized?: boolean;
  /** Called when it is minimised or restored. */
  onMinimizedChange?: (minimized: boolean) => void;
  /** Remembers the place in this browser under this key. */
  storageKey?: string;
  /**
   * The narrowest it can be made, in pixels.
   * @default 240
   */
  minWidth?: number;
  /**
   * The lowest it can be made, in pixels.
   * @default 160
   */
  minHeight?: number;
}

/** A small window over the page that you can keep working beside. */
function FloatingPanel({
  open,
  defaultOpen = false,
  onOpenChange,
  layout: layoutProp,
  defaultLayout,
  onLayoutChange,
  minimized: minimizedProp,
  defaultMinimized = false,
  onMinimizedChange,
  storageKey,
  minWidth = 240,
  minHeight = 160,
  children,
}: FloatingPanelProps) {
  const popup = useRef<HTMLDivElement | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const busy = useRef(false);
  const [layout, setLayoutValue] = useControllableState<FloatingPanelLayout | null>({
    value: layoutProp,
    defaultValue: (defaultLayout as FloatingPanelLayout | undefined) ?? null,
    onChange: (next) => next && onLayoutChange?.(next),
  });
  const [minimized, setMinimizedValue] = useControllableState({
    value: minimizedProp,
    defaultValue: defaultMinimized,
    onChange: onMinimizedChange,
  });

  // Read once in the browser, so the server and the first render agree.
  const restore = useRef(() => {
    const saved = storageKey ? readSaved(storageKey) : null;
    if (saved?.layout) setLayoutValue(saved.layout);
    if (saved?.minimized !== undefined) setMinimizedValue(saved.minimized);
  });
  useEffect(() => restore.current(), []);

  const state = useMemo<PanelState>(
    () => ({
      layout,
      setLayout: (next) => {
        setLayoutValue(next);
        if (storageKey) writeSaved(storageKey, { layout: next, minimized });
      },
      minimized,
      setMinimized: (next) => {
        setMinimizedValue(next);
        if (storageKey) writeSaved(storageKey, { layout: layout ?? undefined, minimized: next });
      },
      minWidth,
      minHeight,
      popup,
      trigger,
      busy,
    }),
    [layout, minimized, minWidth, minHeight, storageKey, setLayoutValue, setMinimizedValue],
  );

  return (
    <PanelContext value={state}>
      <DialogPrimitive.Root
        open={open}
        defaultOpen={defaultOpen}
        modal={false}
        disablePointerDismissal
        onOpenChange={(next, details) => {
          // Escape belongs to the page unless you are in the panel.
          if (details.reason === 'escape-key') {
            const inside = popup.current?.contains(document.activeElement);
            if (!inside || busy.current || isComposing(details.event as KeyboardEvent)) {
              details.cancel();
              return;
            }
          }
          onOpenChange?.(next, details);
        }}
      >
        {children}
      </DialogPrimitive.Root>
    </PanelContext>
  );
}

export interface FloatingPanelTriggerProps extends Omit<DialogPrimitive.Trigger.Props, 'className'> {
  className?: string;
}

/** Opens the panel, which grows out of it. Give it your own button with `render`. */
function FloatingPanelTrigger({ ref, ...props }: FloatingPanelTriggerProps) {
  const { trigger } = usePanel();
  const bothRefs = useMemo(() => mergeRefs(trigger, ref), [trigger, ref]);
  return (
    <DialogPrimitive.Trigger
      data-slot="floating-panel-trigger"
      ref={bothRefs}
      {...props}
    />
  );
}

/** The panels on screen, the one in front last. They stay below dialogs and menus. */
const stack: HTMLElement[] = [];

function raise(panel: HTMLElement): void {
  const at = stack.indexOf(panel);
  if (at !== -1) stack.splice(at, 1);
  stack.push(panel);
  stack.forEach((item, index) => {
    item.style.zIndex = String(40 + Math.min(index, 9));
  });
}

/** Which edges a resize handle pulls. */
interface Edges {
  left?: boolean;
  right?: boolean;
  top?: boolean;
  bottom?: boolean;
}

/** The invisible strips and corners a pointer can pull. */
const HANDLES: [name: string, edges: Edges, className: string][] = [
  ['n', { top: true }, 'top-0 inset-x-3 h-1.5 cursor-ns-resize'],
  ['s', { bottom: true }, 'bottom-0 inset-x-3 h-1.5 cursor-ns-resize'],
  ['w', { left: true }, 'left-0 inset-y-3 w-1.5 cursor-ew-resize'], // lint-ok: logical - edges of the window are physical
  ['e', { right: true }, 'right-0 inset-y-3 w-1.5 cursor-ew-resize'], // lint-ok: logical - edges of the window are physical
  ['nw', { top: true, left: true }, 'top-0 left-0 size-3 cursor-nwse-resize'], // lint-ok: logical - edges of the window are physical
  ['ne', { top: true, right: true }, 'top-0 right-0 size-3 cursor-nesw-resize'], // lint-ok: logical - edges of the window are physical
  ['sw', { bottom: true, left: true }, 'bottom-0 left-0 size-3 cursor-nesw-resize'], // lint-ok: logical - edges of the window are physical
  ['se', { bottom: true, right: true }, 'bottom-0 right-0 size-3 cursor-nwse-resize'], // lint-ok: logical - edges of the window are physical
];

/** A docked panel only has its free side to pull. */
function canPull(edges: Edges, dock: FloatingPanelDock | null): boolean {
  if (!dock) return true;
  const free = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' } as const;
  return Object.keys(edges).length === 1 && edges[free[dock]] === true;
}

/** Follows one pointer until it lets go. Returns how to give up. */
function follow(
  event: ReactPointerEvent<HTMLElement>,
  handlers: { move: (event: PointerEvent) => void; end: (cancelled: boolean) => void },
): () => void {
  const { pointerId, currentTarget } = event;
  try {
    currentTarget.setPointerCapture(pointerId);
  } catch {
    // A pointer that is already gone cannot be held. The window still hears it.
  }
  const move = (next: PointerEvent): void => {
    if (next.pointerId === pointerId) handlers.move(next);
  };
  const stop = (cancelled: boolean): void => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', escape, true);
    handlers.end(cancelled);
  };
  const up = (next: PointerEvent): void => {
    if (next.pointerId === pointerId) stop(false);
  };
  const cancel = (next: PointerEvent): void => {
    if (next.pointerId === pointerId) stop(true);
  };
  const escape = (next: KeyboardEvent): void => {
    if (next.key !== 'Escape') return;
    next.preventDefault();
    next.stopPropagation();
    stop(true);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
  window.addEventListener('keydown', escape, true);
  return () => stop(true);
}

export interface FloatingPanelContentProps extends Omit<DialogPrimitive.Popup.Props, 'className'> {
  /** The built-in texts, for translation. */
  labels?: Partial<FloatingPanelLabels>;
  className?: string;
}

/** The window itself. Name it with a `FloatingPanelTitle` in its header. */
function FloatingPanelContent({ labels: labelsProp, className, children, style, ref, ...props }: FloatingPanelContentProps) {
  const labels = useLabels('floating-panel', defaultLabels, labelsProp);
  const { layout, setLayout, minimized, setMinimized, minWidth, minHeight, popup, trigger, busy } = usePanel();
  const rtl = useDirection() === 'rtl';
  const compact = useMediaQuery('(max-width: 639px)');
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [, setResized] = useState(0);
  const [slot, setSlot] = useState<{ edge: FloatingPanelDock; shown: boolean }>({ edge: 'left', shown: false });
  const [slotFrame, setSlotFrame] = useState<Frame | null>(null);
  /** What is drawn right now, to know where a jump starts from. */
  const drawn = useRef<Frame | null>(null);
  const jump = useRef<{ velocity?: [number, number] } | null>(null);
  const abort = useRef<(() => void) | null>(null);

  const screen = (): Screen => ({
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight,
    rtl: rtl || document.documentElement.dir === 'rtl',
    compact,
    minWidth,
    minHeight,
  });

  /** The height of a minimised panel: its header and nothing else. */
  const folded = (element: HTMLElement): number =>
    (element.querySelector<HTMLElement>('[data-slot="floating-panel-header"]')?.offsetHeight ?? 40) + 2;

  const draw = (element: HTMLElement, frame: Frame): void => {
    element.style.transform = `translate3d(${frame.x}px, ${frame.y}px, 0)`;
    element.style.width = `${frame.width}px`;
    element.style.height = `${frame.height}px`;
    element.style.borderRadius = cornersOf(frame.dock);
    drawn.current = frame;
  };

  useLayoutEffect(() => {
    if (!node || busy.current) return;
    const view = screen();
    const frame = frameOf(resolve(layout, view), view, minimized ? folded(node) : null);
    const from = drawn.current;
    const moving = jump.current;
    jump.current = null;
    node.toggleAttribute('data-animate', Boolean(moving));
    // It grows out of the button that opened it, and goes back into it.
    const source = trigger.current?.isConnected ? trigger.current.getBoundingClientRect() : null;
    node.style.transformOrigin = source
      ? `${source.x + source.width / 2}px ${source.y + source.height / 2}px`
      : `${frame.x + frame.width / 2}px ${frame.y + frame.height / 2}px`;
    draw(node, frame);
    if (moving && from) {
      travel(node, 'translate', [from.x - frame.x, from.y - frame.y], { spring: 'settle', velocity: moving.velocity });
    }
  });

  useLayoutEffect(() => {
    popup.current = node;
    if (!node) return;
    raise(node);
    return () => {
      popup.current = null;
      drawn.current = null;
      abort.current?.();
      stack.splice(stack.indexOf(node), 1);
    };
  }, [node, popup]);

  useEffect(() => {
    prepareAnnouncer();
    // A smaller window must not leave the panel outside it.
    const onResize = (): void => setResized((count) => count + 1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  /** Takes the panel to a new layout, gliding unless it should be there at once. */
  const settle = (next: FloatingPanelLayout, glide: { velocity?: [number, number] } | null): void => {
    const before = layout?.dock ?? null;
    jump.current = glide;
    setLayout(next);
    if (next.dock !== before) announce(next.dock ? labels[dockedLabel[next.dock]] : labels.floating);
  };

  /** A panel in the air stops under your finger. */
  const catchInFlight = (element: HTMLElement): Frame => {
    const frame = { ...(drawn.current as Frame) };
    const running = element.getAnimations().filter((animation) => 'transitionProperty' in animation === false);
    if (!running.length) return frame;
    const box = element.getBoundingClientRect();
    running.forEach((animation) => animation.cancel());
    return { ...frame, x: box.x, y: box.y };
  };

  const drag = (event: ReactPointerEvent<HTMLElement>): void => {
    const target = event.target as Element;
    const control = target.closest('button, a, input, textarea, select, [data-no-drag]');
    // The arrange menu is portalled, but React still passes its events through the header.
    if (!node || compact || event.button !== 0 || !event.currentTarget.contains(target)) return;
    if (control && control.getAttribute('data-slot') !== 'floating-panel-move') return;
    // No text selection while dragging. The grip still takes focus.
    event.preventDefault();
    if (control instanceof HTMLElement) control.focus({ preventScroll: true });

    const view = screen();
    const start = resolve(layout, view);
    const from = catchInFlight(node);
    node.toggleAttribute('data-animate', false);
    draw(node, from);
    const grabbed = { x: event.clientX - from.x, y: event.clientY - from.y };
    const speed = { x: new VelocityTracker(), y: new VelocityTracker() };
    let size = { width: from.width, height: from.height };
    let moved = false;
    let edge: FloatingPanelDock | null = null;
    let position = { x: from.x, y: from.y };
    busy.current = true;

    abort.current = follow(event, {
      move: (next) => {
        if (!moved) {
          if (Math.hypot(next.clientX - event.clientX, next.clientY - event.clientY) < 4) return;
          moved = true;
          node.toggleAttribute('data-dragging', true);
          if (from.dock) {
            // Pulled off its edge it takes its floating size, with the grip still under the finger.
            const full = sizeWithin(start.width, start.height, view);
            size = { width: full.width, height: minimized ? from.height : full.height };
            grabbed.x = clamp((grabbed.x / from.width) * size.width, 16, size.width - 16);
            grabbed.y = Math.min(grabbed.y, 24);
          }
        }
        const x = next.clientX - grabbed.x;
        const y = next.clientY - grabbed.y;
        speed.x.add(x);
        speed.y.add(y);
        position = {
          x: rubberBand(x, MARGIN, view.width - size.width - MARGIN, 120),
          y: rubberBand(y, MARGIN, view.height - size.height - MARGIN, 120),
        };
        draw(node, { ...size, ...position, dock: null });
        const at = edgeAt(next.clientX, next.clientY, view);
        if (at !== edge) {
          edge = at;
          if (at) setSlotFrame(dockFrame(at, start, view));
          setSlot((current) => ({ edge: at ?? current.edge, shown: at !== null }));
        }
      },
      end: (cancelled) => {
        abort.current = null;
        busy.current = false;
        node.toggleAttribute('data-dragging', false);
        setSlot((current) => ({ ...current, shown: false }));
        if (!moved || cancelled) {
          jump.current = {};
          setResized((count) => count + 1);
          return;
        }
        const velocity: [number, number] = [speed.x.read(), speed.y.read()];
        const whole = sizeWithin(start.width, start.height, view);
        if (edge) {
          const place = keepOnScreen(position.x, position.y, whole.width, whole.height, view);
          settle({ ...whole, ...place, dock: edge }, { velocity });
          return;
        }
        // A throw carries on to where it would have come to rest, but not off the screen.
        const rest = keepOnScreen(
          project(position.x, velocity[0], 0.995),
          project(position.y, velocity[1], 0.995),
          size.width,
          size.height,
          view,
        );
        // A minimised panel keeps the floating height it will have again.
        const y = minimized && rest.y + size.height / 2 > view.height / 2 ? rest.y + size.height - whole.height : rest.y;
        settle({ ...whole, x: rest.x, y: Math.max(MARGIN, y), dock: null }, { velocity });
      },
    });
  };

  const resize = (event: ReactPointerEvent<HTMLElement>, edges: Edges): void => {
    if (!node || event.button !== 0 || !drawn.current) return;
    event.preventDefault();
    const view = screen();
    const start = resolve(layout, view);
    const from = drawn.current;
    let frame = from;
    busy.current = true;
    node.toggleAttribute('data-animate', false);
    node.toggleAttribute('data-resizing', true);

    abort.current = follow(event, {
      move: (next) => {
        const dx = next.clientX - event.clientX;
        const dy = next.clientY - event.clientY;
        const margin = from.dock ? 0 : MARGIN;
        let { x, y, width, height } = from;
        if (edges.right) width = clamp(from.width + dx, minWidth, view.width - from.x - margin);
        if (edges.left) {
          width = clamp(from.width - dx, minWidth, from.x + from.width - margin);
          x = from.x + from.width - width;
        }
        if (edges.bottom) height = clamp(from.height + dy, minHeight, view.height - from.y - margin);
        if (edges.top) {
          height = clamp(from.height - dy, minHeight, from.y + from.height - margin);
          y = from.y + from.height - height;
        }
        frame = { x, y, width, height, dock: from.dock };
        draw(node, frame);
      },
      end: (cancelled) => {
        abort.current = null;
        busy.current = false;
        node.toggleAttribute('data-resizing', false);
        if (cancelled || frame === from) {
          setResized((count) => count + 1);
          return;
        }
        if (!from.dock) settle({ x: frame.x, y: frame.y, width: frame.width, height: frame.height, dock: null }, null);
        else if (compact || from.dock === 'top' || from.dock === 'bottom') settle({ ...start, height: frame.height }, null);
        else settle({ ...start, width: frame.width }, null);
      },
    });
  };

  const nudge = (event: ReactKeyboardEvent<HTMLElement>): void => {
    const arrows = { ArrowLeft: ['left', -1, 0], ArrowRight: ['right', 1, 0], ArrowUp: ['top', 0, -1], ArrowDown: ['bottom', 0, 1] } as const;
    const arrow = arrows[event.key as keyof typeof arrows];
    if (!arrow || compact || !node || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const [side, dx, dy] = arrow;
    const view = screen();
    const current = resolve(layout, view);
    const size = sizeWithin(current.width, current.height, view);
    if (current.dock) {
      const away = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' } as const;
      if (side !== away[current.dock]) return;
      const edge = {
        left: { x: MARGIN, y: current.y },
        right: { x: view.width - size.width - MARGIN, y: current.y },
        top: { x: current.x, y: MARGIN },
        bottom: { x: current.x, y: view.height - size.height - MARGIN },
      }[current.dock];
      settle({ ...size, ...keepOnScreen(edge.x, edge.y, size.width, size.height, view), dock: null }, null);
      return;
    }
    const step = event.shiftKey ? 64 : 16;
    const from = frameOf(current, view, minimized ? folded(node) : null);
    const next = keepOnScreen(from.x + dx * step, from.y + dy * step, from.width, from.height, view);
    // Already against that edge: one more press cuts it flush to it.
    if (next.x === from.x && next.y === from.y) settle({ ...current, ...size, dock: side }, null);
    else settle({ ...size, x: next.x, y: current.y + (next.y - from.y), dock: null }, null);
  };

  const place = (target: Place, byKeys: boolean): void => {
    const view = screen();
    const current = resolve(layout, view);
    const size = sizeWithin(current.width, current.height, view);
    const glide = byKeys ? null : {};
    if (target === 'left' || target === 'right' || target === 'top' || target === 'bottom') {
      settle({ ...current, ...size, dock: target }, glide);
      return;
    }
    const corner =
      target === 'float'
        ? { x: current.x, y: current.y }
        : {
            x: target === 'topLeft' || target === 'bottomLeft' ? MARGIN : view.width,
            y: target === 'topLeft' || target === 'topRight' ? MARGIN : view.height,
          };
    settle({ ...size, ...keepOnScreen(corner.x, corner.y, size.width, size.height, view), dock: null }, glide);
  };

  const onGripKey = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as const;
    const arrow = arrows[event.key as keyof typeof arrows];
    if (!arrow || !drawn.current) return;
    event.preventDefault();
    const view = screen();
    const current = resolve(layout, view);
    const from = drawn.current;
    const step = event.shiftKey ? 64 : 16;
    // The keys move the corner the grip sits in, wherever that is.
    const atStart = from.dock === 'right' || (!from.dock && view.rtl);
    const atTop = from.dock === 'bottom';
    const size = sizeWithin(from.width + arrow[0] * step * (atStart ? -1 : 1), from.height + arrow[1] * step * (atTop ? -1 : 1), view);
    if (from.dock === 'left' || from.dock === 'right') settle({ ...current, width: size.width }, null);
    else if (from.dock) settle({ ...current, height: size.height }, null);
    else settle({ ...size, x: atStart ? from.x + from.width - size.width : from.x, y: from.y, dock: null }, null);
  };

  const dock = compact ? 'bottom' : (layout?.dock ?? null);
  const state: WindowState = { labels, compact, minimized, setMinimized: (next) => {
    jump.current = {};
    setMinimized(next);
  }, dock, drag, nudge, place };

  const hidden = {
    left: 'inset(0 100% 0 0)',
    right: 'inset(0 0 0 100%)',
    top: 'inset(0 0 100% 0)',
    bottom: 'inset(100% 0 0 0)',
  }[slot.edge];
  const gripAtStart = dock === 'right' || (!dock && rtl);

  const panelRef = useMemo(() => mergeRefs(setNode, ref), [setNode, ref]);
  return (
    <DialogPrimitive.Portal>
      {slotFrame ? (
        <div
          aria-hidden="true"
          data-slot="floating-panel-slot"
          data-shown={slot.shown || undefined}
          data-edge={slot.edge}
          className="pointer-events-none fixed z-40 rounded-lg border-2 border-ring bg-accent/60 opacity-0 transition-[opacity,clip-path] duration-[120ms,240ms] ease-snap data-shown:opacity-100 motion-reduce:transition-[opacity]"
          style={{
            left: slotFrame.x + 4,
            top: slotFrame.y + 4,
            width: slotFrame.width - 8,
            height: slotFrame.height - 8,
            clipPath: slot.shown ? 'inset(0 0 0 0)' : hidden,
          }}
        />
      ) : null}
      <DialogPrimitive.Popup
        ref={panelRef}
        data-slot="floating-panel-content"
        data-dock={dock ?? undefined}
        data-minimized={minimized || undefined}
        className={cn(
          'sn-settle group/panel fixed z-40 flex flex-col overflow-hidden border border-transparent bg-popover text-sm text-popover-foreground shadow-lg outline-none', // lint-ok: outline - focus lands on the panel only when it holds nothing to focus
          'data-animate:not-data-ending-style:[transition:width_var(--spring-settle),height_var(--spring-settle),border-radius_var(--spring-move),scale_var(--spring-settle),opacity_160ms]',
          'data-dragging:shadow-xl data-dragging:select-none data-resizing:select-none motion-reduce:data-animate:transition-[opacity]',
          className,
        )}
        style={{ left: 0, top: 0, ...style }}
        onPointerDownCapture={(event) => raise(event.currentTarget)}
        onFocusCapture={(event) => raise(event.currentTarget)}
        {...props}
      >
        <WindowContext value={state}>{children}</WindowContext>
        {minimized
          ? null
          : HANDLES.filter(([, edges]) => canPull(edges, dock) && (!compact || edges.top)).map(([name, edges, handle]) => (
              <span
                key={name}
                aria-hidden="true"
                data-slot="floating-panel-handle"
                data-edge={name}
                // On a phone the one handle is wider, and shows that it is there.
                className={cn('absolute touch-none', handle, compact && 'inset-x-0 flex h-3 justify-center pt-1')}
                onPointerDown={(event) => resize(event, edges)}
              >
                {compact ? <span className="h-1 w-9 rounded-full bg-input" /> : null}
              </span>
            ))}
        {minimized || compact ? null : (
          <button
            type="button"
            data-slot="floating-panel-resize"
            aria-label={labels.resize}
            className={cn(
              'sn-focus-inset absolute size-4 touch-none rounded-sm text-muted-foreground',
              dock === 'bottom' ? 'top-0.5' : 'bottom-0.5',
              gripAtStart ? 'left-0.5' : 'right-0.5', // lint-ok: logical - the grip follows the free corner of the window
              (dock === 'bottom') === gripAtStart ? 'cursor-nwse-resize' : 'cursor-nesw-resize',
            )}
            onKeyDown={onGripKey}
            onPointerDown={(event) =>
              resize(event, {
                [gripAtStart ? 'left' : 'right']: dock !== 'top' && dock !== 'bottom',
                [dock === 'bottom' ? 'top' : 'bottom']: dock !== 'left' && dock !== 'right',
              })
            }
          >
            {/* Two short strokes across the corner, turned to the corner it is in. */}
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              aria-hidden="true"
              style={{ scale: `${gripAtStart ? -1 : 1} ${dock === 'bottom' ? -1 : 1}` }}
            >
              <path d="M12 7 7 12M12 11l-1 1" />
            </svg>
          </button>
        )}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  );
}

const toolStyles = cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'sn-target relative shrink-0');

/** The bar you drag the panel by. It starts with a grip that the keyboard can use. */
function FloatingPanelHeader({ className, children, onPointerDown, ...props }: ComponentProps<'div'>) {
  const { labels, compact, drag, nudge } = useWindow();
  return (
    <>
      <div
        data-slot="floating-panel-header"
        className={cn(
          'flex shrink-0 items-center gap-0.5 p-1.5',
          !compact && 'cursor-grab touch-none group-data-dragging/panel:cursor-grabbing',
          className,
        )}
        onPointerDown={(event) => {
          onPointerDown?.(event);
          if (!event.defaultPrevented) drag(event);
        }}
        {...props}
      >
        {compact ? null : (
          <button
            type="button"
            data-slot="floating-panel-move"
            aria-label={labels.move}
            aria-description={labels.moveHelp}
            aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
            className={cn(toolStyles, 'w-6 cursor-grab text-muted-foreground group-data-dragging/panel:cursor-grabbing')}
            onKeyDown={nudge}
          >
            <GripVerticalIcon aria-hidden="true" />
          </button>
        )}
        {children}
      </div>
      <div aria-hidden="true" className="sn-slice" />
    </>
  );
}

export interface FloatingPanelTitleProps extends Omit<DialogPrimitive.Title.Props, 'className'> {
  className?: string;
}

/** Names the panel. Long names are cut short. */
function FloatingPanelTitle({ className, ...props }: FloatingPanelTitleProps) {
  return (
    <DialogPrimitive.Title
      data-slot="floating-panel-title"
      className={cn('min-w-0 flex-1 truncate ps-1 text-sm font-semibold select-none', className)}
      {...props}
    />
  );
}

/** A menu that docks the panel or sends it to a corner, for people who do not drag. */
function FloatingPanelArrange({ className, ...props }: ComponentProps<'button'>) {
  const { labels, compact, dock, place } = useWindow();
  if (compact) return null;
  const item = (target: Place, label: string, Icon: typeof SquareIcon) => (
    <DropdownMenuItem key={target} onClick={(event) => place(target, event.detail === 0)}>
      <Icon aria-hidden="true" />
      {label}
    </DropdownMenuItem>
  );
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-slot="floating-panel-arrange"
        aria-label={labels.arrange}
        className={cn(toolStyles, 'data-popup-open:bg-accent', className)}
        {...(props as object)}
      >
        <AppWindowIcon aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        {dock ? item('float', labels.float, AppWindowIcon) : null}
        {item('left', labels.dockLeft, PanelLeftIcon)}
        {item('right', labels.dockRight, PanelRightIcon)}
        {item('top', labels.dockTop, PanelTopIcon)}
        {item('bottom', labels.dockBottom, PanelBottomIcon)}
        <DropdownMenuSeparator />
        {item('topLeft', labels.topLeft, ArrowUpLeftIcon)}
        {item('topRight', labels.topRight, ArrowUpRightIcon)}
        {item('bottomLeft', labels.bottomLeft, ArrowDownLeftIcon)}
        {item('bottomRight', labels.bottomRight, ArrowDownRightIcon)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Folds the panel down to its header, and back. */
function FloatingPanelMinimize({ className, onClick, ...props }: ComponentProps<'button'>) {
  const { labels, minimized, setMinimized } = useWindow();
  return (
    <button
      type="button"
      data-slot="floating-panel-minimize"
      aria-label={minimized ? labels.restore : labels.minimize}
      className={cn(toolStyles, className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) setMinimized(!minimized);
      }}
      {...props}
    >
      <Swap value={minimized} effect="pop">
        {minimized ? <SquareIcon aria-hidden="true" className="size-3.5" /> : <MinusIcon aria-hidden="true" className="size-4" />}
      </Swap>
    </button>
  );
}

export interface FloatingPanelCloseProps extends Omit<DialogPrimitive.Close.Props, 'className'> {
  className?: string;
}

/** Closes the panel. */
function FloatingPanelClose({ className, children, ...props }: FloatingPanelCloseProps) {
  const { labels } = useWindow();
  return (
    <DialogPrimitive.Close
      data-slot="floating-panel-close"
      aria-label={children ? undefined : labels.close}
      className={cn(children ? buttonVariants({ variant: 'outline', size: 'sm' }) : toolStyles, className)}
      {...props}
    >
      {children ?? <XIcon aria-hidden="true" />}
    </DialogPrimitive.Close>
  );
}

/** What is in the panel. It scrolls on its own. */
function FloatingPanelBody({ className, ...props }: ComponentProps<'div'>) {
  const { minimized } = useWindow();
  return (
    <div
      data-slot="floating-panel-body"
      // Folded away, nothing in it can be reached.
      inert={minimized}
      className={cn(
        'min-h-0 flex-1 overflow-auto overscroll-contain px-3.5 py-3 [transition:opacity_160ms,visibility_300ms]',
        minimized && 'invisible opacity-0',
        className,
      )}
      {...props}
    />
  );
}

export {
  FloatingPanel,
  FloatingPanelArrange,
  FloatingPanelBody,
  FloatingPanelClose,
  FloatingPanelContent,
  FloatingPanelHeader,
  FloatingPanelMinimize,
  FloatingPanelTitle,
  FloatingPanelTrigger,
};
export type { FloatingPanelDock, FloatingPanelLayout };
