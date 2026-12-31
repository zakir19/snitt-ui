/**
 * Everything fingers, mouse and wheel do to a picture: zoom, pan, swipe to the
 * next one and pull down to close. It writes to the DOM directly, so a drag
 * never waits for React.
 */
import { project, rubberBand, VelocityTracker } from '../../lib/gesture.ts';

export const MAX_ZOOM = 4;

export interface Gestures {
  /** Zooms by a factor around the middle. */
  zoomBy: (factor: number) => void;
  /** Moves a zoomed picture. Returns false when it is not zoomed. */
  panBy: (x: number, y: number) => boolean;
  reset: () => void;
  destroy: () => void;
}

export interface GestureOptions {
  /** The layer of the slide in front that is zoomed and moved. */
  layer: () => HTMLElement | null;
  /** The strip that holds the slides. */
  track: () => HTMLElement | null;
  /** How many pictures there are on each side. */
  room: () => { before: boolean; after: boolean };
  /** A swipe ended. `by` is 0 when the strip goes back, `offset` is where it was let go. */
  onStep: (by: -1 | 0 | 1, offset: number, velocity: number) => void;
  onDismiss: () => void;
  /** Pulled down this far, from 0 to 1. */
  onPull: (amount: number) => void;
  onZoom: (scale: number) => void;
}

interface Point {
  x: number;
  y: number;
}

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export function createGestures(stage: HTMLElement, options: GestureOptions): Gestures {
  let scale = 1;
  let x = 0;
  let y = 0;
  const fingers = new Map<number, Point>();
  const speedX = new VelocityTracker();
  const speedY = new VelocityTracker();
  let mode: 'idle' | 'press' | 'pan' | 'swipe' | 'pull' | 'pinch' = 'idle';
  let origin: Point = { x: 0, y: 0 };
  let start: Point = { x: 0, y: 0 };
  let offset = 0;
  let pinch = { distance: 1, scale: 1, point: { x: 0, y: 0 } };
  let tap = { time: 0, x: 0, y: 0 };
  let onPicture = false;
  let held: HTMLElement | null = null;

  /** A point measured from the middle of the stage, where the picture sits. */
  const fromMiddle = (clientX: number, clientY: number): Point => {
    const box = stage.getBoundingClientRect();
    return { x: clientX - box.left - box.width / 2, y: clientY - box.top - box.height / 2 };
  };

  /** How far the picture may move at a given zoom before showing its edge. */
  const reach = (at: number): Point => {
    const picture = options.layer()?.firstElementChild as HTMLElement | null;
    if (!picture) return { x: 0, y: 0 };
    return {
      x: Math.max(0, (picture.offsetWidth * at - stage.clientWidth) / 2),
      y: Math.max(0, (picture.offsetHeight * at - stage.clientHeight) / 2),
    };
  };

  const write = (glide: boolean): void => {
    const layer = options.layer();
    if (!layer) return;
    held = layer;
    layer.toggleAttribute('data-gliding', glide);
    layer.style.translate = `${x}px ${y}px`;
    layer.style.scale = `${scale}`;
  };

  const settle = (next: number, at: Point, anchor: Point = at): void => {
    const size = clamp(next, 1, MAX_ZOOM);
    const ratio = size / scale;
    const limit = reach(size);
    x = clamp(at.x - (anchor.x - x) * ratio, -limit.x, limit.x);
    y = clamp(at.y - (anchor.y - y) * ratio, -limit.y, limit.y);
    scale = size;
    write(true);
    options.onZoom(scale);
  };

  /** Takes a picture that is still gliding where it is now. */
  const catchUp = (): void => {
    const layer = options.layer();
    if (!layer?.hasAttribute('data-gliding')) return;
    const style = getComputedStyle(layer);
    scale = Number.parseFloat(style.scale) || 1;
    const [atX = 0, atY = 0] = style.translate === 'none' ? [] : style.translate.split(' ').map(Number.parseFloat);
    x = atX;
    y = atY || 0;
    write(false);
  };

  const spread = (): { distance: number; point: Point } => {
    const [a, b] = [...fingers.values()] as [Point, Point];
    return {
      distance: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      point: fromMiddle((a.x + b.x) / 2, (a.y + b.y) / 2),
    };
  };

  const rest = (): void => {
    speedX.reset();
    speedY.reset();
  };

  const down = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    if ((event.target as Element).closest('button, a, input')) return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    // Keeps the drag when it leaves the stage. A pointer made by a script has nothing to capture.
    try {
      stage.setPointerCapture(event.pointerId);
    } catch {}
    if (fingers.size === 2) {
      catchUp();
      if (mode === 'swipe') options.onStep(0, offset, 0);
      mode = 'pinch';
      const now = spread();
      pinch = { distance: now.distance, scale, point: { x: (now.point.x - x) / scale, y: (now.point.y - y) / scale } };
      return;
    }
    const box = options.layer()?.firstElementChild?.getBoundingClientRect();
    onPicture = Boolean(
      box && event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom,
    );
    mode = 'press';
    start = { x: event.clientX, y: event.clientY };
    origin = { x, y };
    offset = 0;
    rest();
    // A strip that is still sliding is caught where it is.
    const track = options.track();
    if (!track?.getAnimations().length) return;
    const carried = Number.parseFloat(getComputedStyle(track).translate) || 0;
    for (const running of track.getAnimations()) running.cancel();
    track.style.translate = `${carried}px 0`;
    offset = carried;
    start.x -= carried;
    mode = 'swipe';
  };

  const move = (event: PointerEvent): void => {
    if (!fingers.has(event.pointerId) || mode === 'idle') return;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (mode === 'pinch') {
      if (fingers.size < 2) return;
      const now = spread();
      scale = rubberBand((pinch.scale * now.distance) / pinch.distance, 1, MAX_ZOOM, 1.5);
      x = now.point.x - pinch.point.x * scale;
      y = now.point.y - pinch.point.y * scale;
      write(false);
      options.onZoom(scale);
      return;
    }
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (mode === 'press') {
      if (Math.hypot(dx, dy) < 6) return;
      catchUp();
      origin = { x, y };
      // The first few pixels decide what this drag is.
      mode = scale > 1 ? 'pan' : Math.abs(dx) > Math.abs(dy) ? 'swipe' : 'pull';
      stage.toggleAttribute('data-dragging', true);
    }
    speedX.add(event.clientX, event.timeStamp);
    speedY.add(event.clientY, event.timeStamp);
    if (mode === 'pan') {
      const limit = reach(scale);
      x = rubberBand(origin.x + dx, -limit.x, limit.x, stage.clientWidth);
      y = rubberBand(origin.y + dy, -limit.y, limit.y, stage.clientHeight);
      write(false);
    } else if (mode === 'swipe') {
      const rtl = stage.matches(':dir(rtl)');
      const { before, after } = options.room();
      // Dragging to the left brings what is on the right.
      const open = dx < 0 ? (rtl ? before : after) : rtl ? after : before;
      offset = open ? dx : rubberBand(dx, 0, 0, stage.clientWidth * 0.4);
      const track = options.track();
      if (track) {
        for (const running of track.getAnimations()) running.cancel();
        track.style.translate = `${offset}px 0`;
      }
    } else {
      x = dx * 0.7;
      y = dy > 0 ? dy : rubberBand(dy, 0, 0, stage.clientHeight * 0.3);
      const amount = clamp(y / (stage.clientHeight * 0.6), 0, 1);
      scale = 1 - amount * 0.35;
      write(false);
      options.onPull(amount);
    }
  };

  const up = (event: PointerEvent): void => {
    if (!fingers.delete(event.pointerId)) return;
    stage.removeAttribute('data-dragging');
    const cancelled = event.type === 'pointercancel';
    const now = event.timeStamp;
    const vx = speedX.read(now);
    const vy = speedY.read(now);

    if (mode === 'pinch') {
      if (fingers.size) return;
      const point = { x, y };
      settle(scale, point, point);
    } else if (mode === 'pan') {
      const limit = reach(scale);
      x = clamp(project(x, vx, 0.995), -limit.x, limit.x);
      y = clamp(project(y, vy, 0.995), -limit.y, limit.y);
      write(true);
    } else if (mode === 'swipe') {
      const rtl = stage.matches(':dir(rtl)');
      const end = cancelled ? 0 : project(offset, vx, 0.99);
      const by: 1 | -1 = offset < 0 !== rtl ? 1 : -1;
      const { before, after } = options.room();
      const far = Math.abs(end) > stage.clientWidth / 2 && Math.sign(end) === Math.sign(offset);
      options.onStep(far && (by > 0 ? after : before) ? by : 0, offset, vx);
      offset = 0;
    } else if (mode === 'pull') {
      if (!cancelled && (y > stage.clientHeight * 0.25 || vy > 400) && vy > -100) options.onDismiss();
      else {
        x = 0;
        y = 0;
        scale = 1;
        write(true);
        options.onPull(0);
      }
    } else if (mode === 'press' && !cancelled) {
      const again = now - tap.time < 300 && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) < 30;
      tap = { time: again ? 0 : now, x: event.clientX, y: event.clientY };
      if (again && onPicture) {
        const point = fromMiddle(event.clientX, event.clientY);
        if (scale > 1) settle(1, { x: 0, y: 0 });
        else settle(2.5, point);
      } else if (!onPicture && scale === 1) options.onDismiss();
    }
    mode = 'idle';
  };

  const wheel = (event: WheelEvent): void => {
    event.preventDefault();
    // A trackpad pinch arrives as a wheel with Control held, in small steps.
    const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
    const factor = Math.exp(-delta * (event.ctrlKey ? 0.01 : 0.002));
    const size = clamp(scale * factor, 1, MAX_ZOOM);
    const at = fromMiddle(event.clientX, event.clientY);
    settle(size, at);
    // A notch of a mouse wheel glides, a trackpad follows the fingers.
    if (Math.abs(delta) < 40) write(false);
  };

  stage.addEventListener('pointerdown', down);
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', wheel, { passive: false });

  return {
    // Steps count from where it is heading, so two quick presses are two steps.
    zoomBy(factor) {
      settle(scale * factor, { x: 0, y: 0 });
    },
    panBy(dx, dy) {
      if (scale <= 1) return false;
      const limit = reach(scale);
      x = clamp(x + dx, -limit.x, limit.x);
      y = clamp(y + dy, -limit.y, limit.y);
      write(true);
      return true;
    },
    reset() {
      scale = 1;
      x = 0;
      y = 0;
      offset = 0;
      mode = 'idle';
      fingers.clear();
      if (held) {
        held.removeAttribute('data-gliding');
        held.style.translate = '';
        held.style.scale = '';
      }
      options.onZoom(1);
    },
    destroy() {
      stage.removeEventListener('pointerdown', down);
      stage.removeEventListener('pointermove', move);
      stage.removeEventListener('pointerup', up);
      stage.removeEventListener('pointercancel', up);
      stage.removeEventListener('wheel', wheel);
    },
  };
}
