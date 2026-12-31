import { Component, lazy, Suspense, useRef, type ComponentType, type ReactNode } from 'react';
import { useInView } from '@snitt-ui/react/hooks/use-in-view';

const modules = import.meta.glob<{ default: ComponentType }>('../../../../packages/react/src/components/*/examples/*.tsx');

const loaded = new Map<string, ComponentType>();
function getExample(component: string, id: string): ComponentType | undefined {
  const path = `../../../../packages/react/src/components/${component}/examples/${id}.tsx`;
  const load = modules[path];
  if (!load) return undefined;
  const known = loaded.get(path) ?? lazy(load);
  loaded.set(path, known);
  return known;
}

/** One broken example should not take the page with it. */
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return <p className="text-sm text-muted-foreground">This example could not be loaded. Reload the page to try again.</p>;
  }
}

/** Runs an example from the component's own folder, the same file you can copy. */
export function LiveExample({ component, id }: { component: string; id: string }) {
  const Example = getExample(component, id);
  if (!Example) return null;
  return (
    <Boundary>
      <Suspense>
        {/* oxlint-disable-next-line react/static-components - looked up, made once when the page loads */}
        <Example />
      </Suspense>
    </Boundary>
  );
}

/** For lists: starts loading when it comes near the screen, and only shows, does not respond. */
export function ExamplePicture({ component, id }: { component: string; id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const isNear = useInView(ref, { margin: '300px', once: true });
  return (
    <div ref={ref} inert aria-hidden="true" className="example-stage w-full">
      {isNear ? <LiveExample component={component} id={id} /> : null}
    </div>
  );
}
