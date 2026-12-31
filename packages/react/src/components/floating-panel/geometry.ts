/** Where a floating panel is, and the maths that keeps it on the screen. No DOM and no React here. */

export type FloatingPanelDock = 'left' | 'right' | 'top' | 'bottom';

export interface FloatingPanelLayout {
  /** Distance of the floating panel from the left of the window, in pixels. */
  x: number;
  /** Distance from the top of the window, in pixels. */
  y: number;
  width: number;
  height: number;
  /** The edge it is cut flush to, or `null` while it floats. */
  dock: FloatingPanelDock | null;
}

export interface Screen {
  width: number;
  height: number;
  rtl: boolean;
  /** A phone: the panel is a sheet on the bottom edge. */
  compact: boolean;
  minWidth: number;
  minHeight: number;
}

export interface Frame {
  x: number;
  y: number;
  width: number;
  height: number;
  dock: FloatingPanelDock | null;
}

/** The room kept between a floating panel and the edge of the window. */
export const MARGIN = 8;

/** How close the pointer has to come to an edge for the panel to dock there. */
export const SNAP = 24;

export const clamp = (value: number, min: number, max: number): number => Math.min(Math.max(value, min), Math.max(min, max));

export function sizeWithin(width: number, height: number, screen: Screen): { width: number; height: number } {
  return {
    width: Math.round(clamp(width, screen.minWidth, screen.width - 2 * MARGIN)),
    height: Math.round(clamp(height, screen.minHeight, screen.height - 2 * MARGIN)),
  };
}

/** Fills in what the app did not say: a panel starts in the far bottom corner. */
export function resolve(partial: Partial<FloatingPanelLayout> | null | undefined, screen: Screen): FloatingPanelLayout {
  const size = sizeWithin(partial?.width ?? 320, partial?.height ?? 360, screen);
  return {
    ...size,
    x: partial?.x ?? (screen.rtl ? 2 * MARGIN : screen.width - size.width - 2 * MARGIN),
    y: partial?.y ?? screen.height - size.height - 2 * MARGIN,
    dock: partial?.dock ?? null,
  };
}

/** A position that leaves the whole panel on the screen. */
export function keepOnScreen(x: number, y: number, width: number, height: number, screen: Screen): { x: number; y: number } {
  return {
    x: Math.round(clamp(x, MARGIN, screen.width - width - MARGIN)),
    y: Math.round(clamp(y, MARGIN, screen.height - height - MARGIN)),
  };
}

/** The space a docked panel fills. */
export function dockFrame(dock: FloatingPanelDock, layout: FloatingPanelLayout, screen: Screen): Frame {
  const width = Math.round(clamp(layout.width, screen.minWidth, screen.width - 2 * MARGIN));
  const height = Math.round(clamp(layout.height, screen.minHeight, screen.height * (screen.compact ? 0.7 : 0.9)));
  if (dock === 'left' || dock === 'right') {
    return { dock, width, height: screen.height, x: dock === 'left' ? 0 : screen.width - width, y: 0 };
  }
  return { dock, width: screen.width, height, x: 0, y: dock === 'top' ? 0 : screen.height - height };
}

/**
 * What is actually drawn. A panel that is minimised is only its header, and one
 * in the lower half goes down to where its bottom edge was.
 */
export function frameOf(layout: FloatingPanelLayout, screen: Screen, minimized: number | null): Frame {
  const dock = screen.compact ? 'bottom' : layout.dock;
  let frame: Frame;
  if (dock) {
    frame = dockFrame(dock, layout, screen);
  } else {
    const size = sizeWithin(layout.width, layout.height, screen);
    frame = { ...size, ...keepOnScreen(layout.x, layout.y, size.width, size.height, screen), dock: null };
  }
  if (minimized === null) return frame;
  const low = frame.y + frame.height / 2 > screen.height / 2;
  return { ...frame, height: minimized, y: low ? frame.y + frame.height - minimized : frame.y };
}

/** The edge the pointer is pushing against, if it is close enough to one. */
export function edgeAt(x: number, y: number, screen: Screen): FloatingPanelDock | null {
  const distances: [FloatingPanelDock, number][] = [
    ['left', x],
    ['right', screen.width - x],
    ['top', y],
    ['bottom', screen.height - y],
  ];
  const [edge, distance] = distances.reduce((best, item) => (item[1] < best[1] ? item : best));
  return distance <= SNAP ? edge : null;
}

/** Tight corners where it touches the edge of the window, full ones elsewhere. */
export function cornersOf(dock: FloatingPanelDock | null): string {
  const full = 'var(--radius-xl)';
  const cut = 'var(--radius-cut)';
  const tight = {
    left: [true, false, false, true],
    right: [false, true, true, false],
    top: [true, true, false, false],
    bottom: [false, false, true, true],
  };
  return dock ? tight[dock].map((is) => (is ? cut : full)).join(' ') : full;
}
