import './film.css';
import { Component, type ComponentType, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, type Root } from 'react-dom/client';

/** Shows one example of one component, for `wall/shoot.mjs` to take its picture. */
const examples = import.meta.glob<{ default: ComponentType }>('../../../packages/react/src/components/*/examples/*.tsx');
const names = [...new Set(Object.keys(examples).map((path) => path.split('/').at(-3)!))].sort();
let root: Root | undefined;

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }
  override render(): ReactNode {
    return this.state.failed ? null : this.props.children;
  }
}

Object.assign(window, {
  names,
  examplesOf: (name: string) => Object.keys(examples).filter((path) => path.split('/').at(-3) === name),
  /** Light or dark, and the colour of a card in it. */
  dress(isDark: boolean) {
    document.documentElement.className = isDark ? 'dark' : 'light';
    const probe = document.body.appendChild(Object.assign(document.createElement('i'), { className: 'bg-card' }));
    const pen = document.createElement('canvas').getContext('2d')!;
    pen.fillStyle = getComputedStyle(probe).backgroundColor;
    pen.fillRect(0, 0, 1, 1);
    probe.remove();
    return `#${[...pen.getImageData(0, 0, 1, 1).data].slice(0, 3).map((value) => value.toString(16).padStart(2, '0')).join('')}`;
  },
  async show(path: string, width: number) {
    root?.unmount();
    document.querySelector('#spot')!.innerHTML = '';
    const { default: Example } = await examples[path]!();
    const spot = document.querySelector<HTMLElement>('#spot')!;
    spot.className = 'bg-card text-card-foreground p-5';
    spot.style.cssText = `width:${width}px;box-sizing:border-box;font-family:'Snitt Grotesk';font-size:16px;line-height:1.5;display:flex;justify-content:center;align-items:center`;
    root = createRoot(spot);
    flushSync(() =>
      root!.render(
        <Guard>
          <Example />
        </Guard>,
      ),
    );
    await new Promise((done) => setTimeout(done, 260));
    // What it covers, whatever it left empty around itself.
    let [left, top, right, bottom] = [1e4, 1e4, 0, 0];
    for (const element of spot.querySelectorAll<HTMLElement>('*')) {
      const box = element.getBoundingClientRect();
      const look = getComputedStyle(element);
      if (box.width < 2 || box.height < 2 || look.visibility === 'hidden' || look.opacity === '0') continue;
      const isSeen = element.childElementCount === 0 || look.backgroundColor !== 'rgba(0, 0, 0, 0)' || look.borderTopWidth !== '0px';
      if (!isSeen) continue;
      [left, top, right, bottom] = [Math.min(left, box.left), Math.min(top, box.top), Math.max(right, box.right), Math.max(bottom, box.bottom)];
    }
    return { left: Math.max(0, left), top: Math.max(0, top), right: Math.min(width, right), bottom };
  },
});
