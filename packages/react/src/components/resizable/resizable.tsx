'use client';

import { useImperativeHandle, useRef, type MouseEvent } from 'react';
import {
  Group,
  Panel,
  Separator,
  useDefaultLayout,
  usePanelRef,
  type GroupProps,
  type PanelImperativeHandle,
  type PanelProps,
  type SeparatorProps,
} from 'react-resizable-panels';
import { cn } from '../../lib/utils.ts';
import { useDirection, useLabels } from '../locale-provider/locale-provider.tsx';

const defaultLabels = { handle: 'Resize panels' };

/** Lets the panels glide to their new sizes once. Dragging never goes through this. */
function glide(group: Element | null | undefined): void {
  if (!(group instanceof HTMLElement)) return;
  group.setAttribute('data-animate', '');
  window.clearTimeout(Number(group.dataset.timer));
  group.dataset.timer = String(window.setTimeout(() => group.removeAttribute('data-animate'), 420));
}

/** Where the browser keeps layouts. On the server, and when storage is blocked, nothing is kept. */
const storage = {
  getItem: (key: string): string | null => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Private windows and full storage: the layout is simply not remembered.
    }
  },
};

export interface ResizablePanelGroupProps extends GroupProps {
  /**
   * Remembers the sizes in the browser under this name. Give every panel an
   * `id` too, so they can be told apart next time.
   */
  autoSaveId?: string;
}

/** A row or column of panels with cuts between them that can be dragged. */
function ResizablePanelGroup({ autoSaveId, ...props }: ResizablePanelGroupProps) {
  return autoSaveId ? <SavedGroup id={autoSaveId} {...props} /> : <PlainGroup {...props} />;
}

/** The saved sizes can only be read in the browser, so this waits for them there. */
function SavedGroup({ id, onLayoutChanged, ...props }: GroupProps & { id: string }) {
  const saved = useDefaultLayout({ id, storage });
  return (
    <PlainGroup
      key={saved.defaultLayout ? 'saved' : 'fresh'}
      id={id}
      defaultLayout={saved.defaultLayout}
      onLayoutChanged={(layout, meta) => {
        saved.onLayoutChanged(layout, meta);
        onLayoutChanged?.(layout, meta);
      }}
      {...props}
    />
  );
}

function PlainGroup({ className, orientation = 'horizontal', ...props }: GroupProps) {
  const direction = useDirection();
  return (
    <Group
      data-slot="resizable-panel-group"
      data-orientation={orientation}
      orientation={orientation}
      dir={direction}
      className={cn(
        'rounded-xl [[data-slot=resizable-panel-group]_&]:rounded-cut',
        '[&[data-animate]>[data-panel]]:[transition:flex-grow_var(--spring-move)] motion-reduce:[&[data-animate]>[data-panel]]:transition-none',
        className,
      )}
      {...props}
    />
  );
}

export interface ResizablePanelProps extends PanelProps {}

/** One resizable area. Sizes written as numbers are pixels, strings are percentages. */
function ResizablePanel({ className, panelRef, ...props }: ResizablePanelProps) {
  const own = usePanelRef();
  const element = useRef<HTMLDivElement | null>(null);

  // Collapsing and resizing from code glide like every other jump does.
  useImperativeHandle(panelRef, (): PanelImperativeHandle => {
    const moving = <Result, Args extends unknown[]>(action: (handle: PanelImperativeHandle, ...args: Args) => Result) => {
      return (...args: Args): Result => {
        if (!own.current) throw new Error('The panel is not on the page yet.');
        glide(element.current?.parentElement);
        return action(own.current, ...args);
      };
    };
    return {
      collapse: moving((handle) => handle.collapse()),
      expand: moving((handle) => handle.expand()),
      resize: moving((handle, size: number | string) => handle.resize(size)),
      getSize: () => own.current?.getSize() ?? { asPercentage: 0, inPixels: 0 },
      isCollapsed: () => own.current?.isCollapsed() ?? false,
    };
  }, [own]);

  return (
    <Panel
      data-slot="resizable-panel"
      panelRef={own}
      elementRef={element}
      className={cn(
        // A card with the tight corners of a cut. The group rounds the outside.
        'snitt-cut-open rounded-cut bg-card text-card-foreground [transition:clip-path_var(--spring-press)] motion-reduce:transition-none',
        // A group inside draws its own cards.
        'has-[>[data-slot=resizable-panel-group]]:rounded-none has-[>[data-slot=resizable-panel-group]]:bg-transparent',
        'forced-colors:border forced-colors:border-[CanvasText]',
        className,
      )}
      {...props}
    />
  );
}

export interface ResizableHandleProps extends SeparatorProps {
  /**
   * Keeps a grip showing, for places where people would not think to look.
   * @default false
   */
  withHandle?: boolean;
}

/**
 * The cut between two panels. It opens under the pointer, under focus and while
 * dragged. Double-click it to go back to the first size.
 */
function ResizableHandle({ withHandle = false, className, onDoubleClick, onKeyDown, ...props }: ResizableHandleProps) {
  const labels = useLabels('resizable', defaultLabels);
  return (
    <Separator
      data-slot="resizable-handle"
      data-handle={withHandle ? '' : undefined}
      aria-label={labels.handle}
      className={cn(
        'group/handle relative shrink-0 basis-(--cut,2px) outline-none', // lint-ok: outline - the grip draws the focus ring
        // The library says which way the line runs: a vertical line sits between side-by-side panels.
        'aria-[orientation=vertical]:w-(--cut,2px) aria-[orientation=horizontal]:h-(--cut,2px)',
        className,
      )}
      onDoubleClick={(event: MouseEvent<HTMLDivElement>) => {
        glide(event.currentTarget.parentElement);
        onDoubleClick?.(event);
      }}
      onKeyDown={(event) => {
        // Enter collapses and expands the panel before it, which is a jump.
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) glide(event.currentTarget.parentElement);
        onKeyDown?.(event);
      }}
      {...props}
    >
      <span
        aria-hidden="true"
        data-slot="resizable-grip"
        className={cn(
          'pointer-events-none absolute top-1/2 left-1/2 z-10 h-8 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-input opacity-0', // lint-ok: logical - centring is the same in both directions
          'group-aria-[orientation=horizontal]/handle:h-1 group-aria-[orientation=horizontal]/handle:w-8',
          '[scale:1_0.4] group-aria-[orientation=horizontal]/handle:[scale:0.4_1] [transition:opacity_120ms,scale_var(--spring-pop),background-color_120ms] motion-reduce:[scale:1!important]',
          'group-data-[separator=hover]/handle:opacity-100 group-data-[separator=hover]/handle:[scale:1!important]',
          'group-data-[separator=active]/handle:bg-ring group-data-[separator=active]/handle:opacity-100 group-data-[separator=active]/handle:[scale:1_1.5!important] group-aria-[orientation=horizontal]/handle:group-data-[separator=active]/handle:[scale:1.5_1!important]',
          'group-focus-visible/handle:bg-ring group-focus-visible/handle:opacity-100 group-focus-visible/handle:[scale:1!important] group-focus-visible/handle:outline-2 group-focus-visible/handle:outline-offset-2 group-focus-visible/handle:outline-ring',
          'pointer-coarse:opacity-100 pointer-coarse:[scale:1] group-data-handle/handle:opacity-100 group-data-handle/handle:[scale:1]',
          'group-data-[separator=disabled]/handle:hidden forced-colors:bg-[CanvasText]',
        )}
      />
    </Separator>
  );
}

export { ResizableHandle, ResizablePanel, ResizablePanelGroup, usePanelRef };
