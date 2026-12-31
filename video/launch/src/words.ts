import { clamp, ease, share } from './kit.ts';

export const layer = (className: string, parent: HTMLElement = document.querySelector<HTMLElement>('#film')!): HTMLElement => {
  const element = document.createElement('div');
  element.className = className;
  parent.append(element);
  return element;
};

export interface Line {
  root: HTMLElement;
  words: HTMLElement[];
  /** Where each word stands, from the left of the line, in pixels. */
  spots: { x: number; w: number }[];
}

/** A line of type whose words, or letters, can be moved one by one. */
export function line(text: string, className: string, parent?: HTMLElement, by: 'word' | 'letter' = 'word'): Line {
  const root = layer(`line ${className}`, parent);
  const words = (by === 'word' ? text.split(' ') : [...text]).map((word) => {
    const span = document.createElement('span');
    span.textContent = word;
    root.append(span);
    if (by === 'word') root.append(' ');
    return span;
  });
  return { root, words, spots: [] };
}

/** Has to wait until the letters are there. */
export function measure({ root, words, spots }: Line): void {
  const from = root.getBoundingClientRect().left;
  spots.splice(0, spots.length, ...words.map((word) => ({ x: word.getBoundingClientRect().left - from, w: word.offsetWidth })));
}

/** One short line under what is shown. Its words come and go from left to right. */
export function caption(text: string, from: number, to: number, className = 'caption', parent?: HTMLElement): (t: number) => void {
  const { root, words } = line(text, className, parent);
  const step = Math.min(0.055, 0.3 / words.length);
  return (t) => {
    const isOn = t >= from && t < to + 0.05;
    root.style.visibility = isOn ? 'visible' : 'hidden';
    if (!isOn) return;
    words.forEach((word, index) => {
      const came = share(t, from + index * step, 0.34, ease.out);
      const went = share(t, to - 0.3 + index * step * 0.5, 0.18, ease.in);
      const shown = clamp(came * (1 - went));
      word.style.opacity = String(shown);
      word.style.filter = shown > 0.995 ? 'none' : `blur(${((1 - shown) * 9).toFixed(2)}px)`;
      word.style.translate = `${((1 - came) * -22 + went * 16).toFixed(2)}px 0`;
    });
  };
}
