import { COBALT, SUN } from './chain.ts';
import { markParts } from './intro.ts';
import { at, clamp, cue, ease, mix, share, spring, SPRING, type Scene } from './kit.ts';
import { drawBlade, drawParts, times, turn, type Part, type Pose } from './solid.ts';
import { WORDS } from './wall.ts';
import { layer, line, measure } from './words.ts';

/** The block hops along the words and does what they say. Then up, into the dark, and one last cut. */
const EMBER = '#e85a12';
const LANDS = [at(70.5), at(72), at(73.5)];
const LIFT = at(74.5);
const DARK = at(75.5);
export const LAST = at(77);
export const STOP = at(85);
const FLOOR = 452;
const SMALL = 0.34;

export function end(ctx: CanvasRenderingContext2D): Scene {
  const night = layer('layer night');
  const white = layer('layer');
  const text = ['Copy it.', 'Change it.', 'Ship it.'].map((words, index) => line(words, `do do-${index}`, white));
  const name = line('Snitt', 'name-end', night, 'letter');
  const lines = [line('npm i @snitt-ui/react', 'code', night), line('snitt-ui.vercel.app', 'site', night)];
  const canvas = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
  canvas.style.cssText = 'position:absolute;inset:0';
  night.append(canvas);
  const over = canvas.getContext('2d')!;
  night.style.visibility = white.style.visibility = 'hidden';
  let spots: number[] = [];

  LANDS.forEach((t, index) => {
    cue(t, 'thud', { gain: 0, pitch: 1 + index * 0.12 });
    cue(t + 0.01, 'knock', { gain: -4, pitch: 0.9 + index * 0.18 });
  });
  cue(LANDS[0]! + 0.42, 'pop', { gain: -3, pitch: 1.2 });
  cue(LANDS[1]! + 0.12, 'flip', { gain: -3 });
  cue(LIFT + 0.16, 'whoosh', { gain: 0, long: 0.7, pitch: 1.2 });
  cue(LAST, 'bigcut', { gain: 2 });
  cue(LAST + 0.01, 'drop', { gain: 0 });
  [0, 1, 2, 3, 4].forEach((n) => cue(LAST + 0.22 + n * 0.05, 'tick', { gain: -8, pitch: 1 + n * 0.1 }));

  /** From one place to the next, in an arc. */
  const hop = (t: number, from: number, to: number, high: number): [number, number] => {
    const s = clamp((t - from) / (to - from));
    return [s, Math.sin(s * Math.PI) * high];
  };
  /** Flat for a moment when it lands. */
  const squash = (t: number, land: number): number => (t < land ? 0 : Math.exp(-(t - land) * 11) * Math.cos((t - land) * 24));

  return {
    from: WORDS,
    to: STOP,
    show(isOn) {
      night.style.visibility = white.style.visibility = isOn ? 'visible' : 'hidden';
      if (!isOn) return;
      [...text, name, ...lines].forEach((item) => (item.root.style.visibility = 'inherit'));
      measure(name);
      spots = text.map(({ root }) => {
        const box = root.getBoundingClientRect();
        return box.left + box.width / 2;
      });
    },
    draw(t) {
      const up = share(t, DARK - 0.42, 0.62, ease.travel);
      const isDark = t > DARK - 0.42;
      // The picture goes up with the block: the white page sinks and the night comes down.
      white.style.translate = `0 ${(up * 1080).toFixed(1)}px`;
      night.style.clipPath = 'none';
      night.style.translate = `0 ${((up - 1) * 1080).toFixed(1)}px`;
      night.style.visibility = isDark ? 'visible' : 'hidden';
      text.forEach(({ words }, index) => {
        words.forEach((word, place) => {
          const came = spring(t - LANDS[index]! - place * 0.05, { long: 0.4, bounce: 0.24 });
          word.style.translate = `0 ${((1 - came) * 74).toFixed(1)}px`;
          word.style.opacity = String(clamp(came * 1.5));
        });
      });

      const r = 104;
      const cube = (more: Partial<Part> = {}): Part => ({ x: 0, y: 0, w: 480, h: 480, corners: [r, r, r, r], deep: 130, front: { color: COBALT }, side: SUN, ...more });
      const put = (part: Part, x: number, y: number, scale: number, flat: number, spin = 0, on = ctx): void => {
        const s = [1 + flat * 0.16, 1 - flat * 0.2];
        const base = on.getTransform();
        on.translate(x, y);
        on.scale(s[0]!, s[1]!);
        drawParts(on, [part], { x: 0, y: 0, turn: times(turn(0, 0, 7), turn(-14, -26 + spin)), scale, whole: [480, 480] });
        on.setTransform(base);
      };
      const sink = up * 1080;
      // The first one comes down from the middle and stays on its word.
      const [a, high] = hop(t, WORDS, LANDS[0]!, 60);
      const size = mix(1.13, SMALL, ease.swing(a));
      const x0 = mix(960, spots[0]!, a);
      const y0 = mix(446, FLOOR, a) - high;
      if (sink < 700) put(cube(), x0, y0 + sink + squash(t, LANDS[0]!) * 14, size, squash(t, LANDS[0]!));
      // Its copy comes out of it, goes on to the next word, changes there, and is sent.
      const born = LANDS[0]! + 0.36;
      if (t > born && t < DARK) {
        const out = spring(t - born, SPRING.pop);
        const [b, highB] = hop(t, LANDS[1]! - 0.42, LANDS[1]!, 190);
        const [c, highC] = hop(t, LANDS[2]! - 0.4, LANDS[2]!, 190);
        const x = mix(mix(spots[0]! + out * 176, spots[1]!, ease.sine(b)), spots[2]!, ease.sine(c));
        const flat = squash(t, LANDS[1]!) + squash(t, LANDS[2]!) + share(t, LIFT - 0.26, 0.24, ease.sine) * (t < LIFT ? 1 : 0) * 1.1;
        const fly = share(t, LIFT, 0.6, ease.in);
        const changed = spring(t - LANDS[1]! - 0.06, { long: 0.5, bounce: 0.2 });
        put(cube({ back: { color: EMBER }, side: changed > 0.5 ? '#f49ac1' : SUN, own: turn(0, changed * 180), scale: clamp(out, 0.01, 1.2) }), x, FLOOR - highB - highC - fly * 1400 + sink + flat * 14, SMALL, flat - fly * 1.2, 0);
      }

      if (!isDark) return;
      over.setTransform(1, 0, 0, 1, 0, 0);
      over.clearRect(0, 0, 1920, 1080);
      // It arrives from below, hangs, and is cut into the mark.
      const rise = spring(t - DARK + 0.1, { long: 0.7, bounce: 0.16 });
      const open = spring(t - LAST, SPRING.loose);
      const lock = share(t, LAST + 0.16, 0.6, ease.travel);
      const calm = 1 - lock;
      const scale = mix(0.62, 0.46, lock) * (1 + 0.1 * Math.sin(clamp((t - LAST) / 0.3) * Math.PI));
      const width = 210 + 44 + (name.spots.at(-1)!.x + name.spots.at(-1)!.w);
      const left = 960 - width / 2;
      const pose: Pose = {
        x: mix(960, left + 110, lock), y: mix(1500, 470, rise) + Math.sin(t * 1.9) * 5 * calm, scale, whole: [480, 480],
        turn: times(turn(0, 0, 7 * calm), turn(-14 * calm, (-26 + (1 - rise) * 200) * calm)),
      };
      const isCut = t >= LAST;
      const paper = '#f6f6f3';
      const parts = markParts(isCut ? open : 0, 130 * calm + 0.5, undefined, SUN).map((part) => ({
        ...part, side: isCut && lock > 0.5 ? '#b9bcc6' : '#f49ac1', front: { color: EMBER, print: calm, paint: { color: paper, far: share(t, LAST, 0.5, ease.swing) } },
      }));
      drawParts(over, parts, pose);
      const gone = (t - LAST + 0.1) / 0.2;
      if (gone > 0 && gone < 1.6) drawBlade(over, pose, [480 * 0.175, -480 * 0.86, 72], [480 * 0.175, 480 * 0.86, 72], gone, '#fff');
      // The letters come from far apart and close up.
      name.root.style.left = `${left + 210 + 44}px`;
      name.words.forEach((letter, index) => {
        const came = share(t, LAST + 0.22 + index * 0.045, 0.75, ease.settle);
        letter.style.translate = `${((1 - came) * (60 + index * 74)).toFixed(2)}px 0`;
        letter.style.opacity = String(clamp(came * 1.6));
      });
      lines.forEach(({ root, words }, index) => {
        root.style.opacity = String(share(t, LAST + 0.9 + index * 0.16, 0.3, ease.out));
        words.forEach((word, place) => {
          const came = share(t, LAST + 0.95 + index * 0.16 + place * 0.05, 0.45, ease.out);
          word.style.opacity = String(came);
          word.style.translate = `0 ${((1 - came) * 16).toFixed(2)}px`;
          word.style.filter = came > 0.99 ? 'none' : `blur(${((1 - came) * 7).toFixed(2)}px)`;
        });
      });
    },
    blur: (t) => (t < LAST + 1 ? 8 : t < LAST + 1.8 ? 2 : 1),
  };
}
