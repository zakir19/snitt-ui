import { INK } from './chain.ts';
import { at, clamp, cue, ease, mix, share, spring, SPRING, type Scene } from './kit.ts';
import { hand } from './hand.ts';
import { layer, line, measure } from './words.ts';

/** A sentence that does what it says: a hand presses a word, and the word comes loose. */
const FROM = at(34);
const PRESS = at(36);
export const SHOP = at(38);
/** Height of the loose word when the camera has reached it. The chosen part in the shop is as high. */
export const PILL = { w: 372, h: 172, font: 74 };

export function moves(top: CanvasRenderingContext2D): Scene {
  const root = layer('layer');
  const text = line('It moves because you did', 'moves', root);
  const pill = layer('pill', root);
  root.style.visibility = 'hidden';
  text.words.forEach((_, index) => cue(FROM + 0.02 + index * 0.1, 'slide', { gain: -9, pitch: 0.9 + index * 0.08, pan: -0.4 + index * 0.2 }));
  cue(PRESS + 0.08, 'pop', { gain: -2, pitch: 1.1 });
  cue(SHOP - 0.05, 'whoosh', { gain: -5, long: 0.55 });
  let left = 0;
  let mid: [number, number] = [960, 540];
  const draw = hand([{ t: PRESS, spot: () => [mid[0] + 20, mid[1] + 34], way: 0.55 }], [1500, 1220], [1700, 1300], PRESS + 0.32);
  return {
    from: FROM,
    to: SHOP,
    show(isOn) {
      root.style.visibility = isOn ? 'visible' : 'hidden';
      text.root.style.visibility = isOn ? 'inherit' : 'hidden';
      if (!isOn) return;
      measure(text);
      left = text.root.getBoundingClientRect().left;
    },
    draw(t) {
      const you = text.spots[3]!;
      const press = clamp((t - PRESS + 0.07) / 0.07) * (1 - spring(t - PRESS - 0.05, SPRING.pop));
      const loose = spring(t - PRESS - 0.05, SPRING.loose);
      const into = share(t, SHOP - 0.52, 0.52, ease.travel);
      const [w, h] = [you.w + mix(8, 78, loose), mix(140, 168, loose)];
      const cx = left + you.x + you.w / 2;
      // The camera goes to the word, and the word gets the shape of what comes next.
      const [px, py] = [mix(cx, 960, into), 540];
      mid = [px, py];
      text.words.forEach((word, index) => {
        const came = spring(t - FROM - index * 0.1 + 0.1, { long: 0.42, bounce: 0.1 });
        const away = Math.sign(index - 3) * loose * 34 + Math.sign(index - 3) * into * 1500;
        word.style.translate = `${((1 - came) * 90 + away + (px - cx) * (index === 3 ? 1 : 0.5)).toFixed(2)}px ${((1 - came) * 0).toFixed(1)}px`;
        word.style.opacity = String(clamp(came * 1.3));
        word.style.filter = came > 0.98 ? 'none' : `blur(${((1 - clamp(came)) * 10).toFixed(2)}px)`;
        word.style.color = index === 3 ? `color-mix(in srgb, #fff ${(clamp(loose * 1.6) * 100).toFixed(0)}%, ${INK})` : '';
        word.style.scale = index === 3 ? String((1 - press * 0.07) * mix(1, PILL.font / 124, into)) : '1';
        word.style.fontWeight = '';
      });
      const shown = clamp(loose * 2.4);
      const size = [mix(w, PILL.w, into), mix(h, PILL.h, into)];
      Object.assign(pill.style, {
        visibility: shown > 0 ? 'inherit' : 'hidden',
        width: `${size[0]}px`, height: `${size[1]}px`, left: `${px - size[0]! / 2}px`, top: `${py - size[1]! / 2}px`,
        borderRadius: `${mix(18, size[1]! / 2, clamp(loose))}px`, scale: String((1 - press * 0.05) * mix(0.86, 1, clamp(loose, 0, 1.3))),
      });
      draw(top, t);
    },
    blur: (t) => (t < FROM + 0.6 || t > SHOP - 0.56 || Math.abs(t - PRESS) < 0.5 ? 8 : 2),
  };
}
