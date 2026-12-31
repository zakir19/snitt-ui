import { useInView } from '@snitt-ui/react/hooks/use-in-view';
import { Component, useEffect, useRef, useState, type ComponentType, type Key, type ReactNode, type RefObject } from 'react';

export interface LaterProps<Props extends object> {
  /** The component, only on the server. */
  drawn?: ComponentType<Props>;
  /** Fetches the same component in the browser. */
  load: () => Promise<ComponentType<Props>>;
  /** Another key starts the component afresh. */
  round?: Key;
  give: Props;
}

const nameOf = (element: Element): string => element.getAttribute('aria-label') ?? element.textContent ?? '';
/** What the keyboard can stop at. The living component also holds copies that nobody can reach, such as the text under a gliding choice. */
const stopsIn = (element: HTMLElement | null): HTMLElement[] =>
  [...(element?.querySelectorAll<HTMLElement>('a[href], button, input, [tabindex="0"]') ?? [])].filter((stop) => stop.tabIndex >= 0 && !stop.closest('[inert]'));

/**
 * Somebody quick may already be in the drawing with the keyboard, and keeps their
 * place in what replaces it. Only a class gets to look at the page in the last
 * moment before it changes. A frame earlier is too early: they may still press Tab.
 */
class KeepPlace extends Component<{ box: RefObject<HTMLDivElement | null>; isLiving: boolean; children: ReactNode }> {
  override getSnapshotBeforeUpdate(before: Readonly<{ isLiving: boolean }>): string | null {
    const { activeElement } = document;
    return this.props.isLiving && !before.isLiving && activeElement && this.props.box.current?.contains(activeElement) ? nameOf(activeElement) : null;
  }

  override componentDidUpdate(_props: unknown, _state: unknown, place: string | null): void {
    if (place === null) return;
    const stops = stopsIn(this.props.box.current);
    // By its name: there may be more or fewer things before it now.
    (stops.find((stop) => nameOf(stop) === place) ?? stops[0])?.focus({ preventScroll: true });
  }

  override render(): ReactNode {
    return this.props.children;
  }
}

/**
 * Something heavy, far down the page. The server draws it, and the browser leaves
 * that drawing alone until somebody is on the way there. Then it fetches the
 * component and puts the living one in its place.
 *
 * Not `lazy` in a `Suspense`: a context that changes above it, as the router's
 * does, makes React throw away the drawing before the component is there.
 */
export function Later<Props extends object>({ drawn: Drawn, load, round, give }: LaterProps<Props>) {
  const box = useRef<HTMLDivElement>(null);
  const isNear = useInView(box, { margin: '160% 0px', once: true });
  const [Living, setLiving] = useState<ComponentType<Props>>();
  useEffect(() => {
    if (!isNear) return;
    let isHere = true;
    load().then(
      (component) => {
        if (isHere) setLiving(() => component);
      },
      (error: unknown) => console.error('This part stays a drawing, because its code did not arrive.', error),
    );
    return () => {
      isHere = false;
    };
  }, [isNear, load]);
  if (Drawn) return <div><Drawn {...give} /></div>;
  return (
    <KeepPlace box={box} isLiving={Boolean(Living)}>
      {Living ? (
        <div key="living" ref={box} data-arrived="">
          <Living key={round} {...give} />
        </div>
      ) : (
        // Empty on purpose, and never compared: whatever the server put in here stays.
        <div key="drawn" ref={box} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: '' }} />
      )}
    </KeepPlace>
  );
}
