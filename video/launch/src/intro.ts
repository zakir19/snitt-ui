import { CHAIN_SCALE, CHAIN_X, CHAIN_Y, COBALT, END, SUN } from './chain.ts';
import { at, clamp, cue, ease, mix, path, share, spring, SPRING, type Scene } from './kit.ts';
import { drawBlade, drawParts, drawPrint, times, turn, type Part, type Pose } from './solid.ts';
import { line, measure } from './words.ts';

/*
 * Into the front of the block until it is all there is, along the word that is printed on it, and
 * out again. Then it is quiet, and the block gets the one cut that makes it the mark.
 */
const DIVE = END;
const OUT = at(25);
export const SNIP = at(27);
const RING = SNIP + 0.2;
const FALL = at(28.45);
export const MARKS = at(30);

const SIZE = 480;
const WORD = 'Introducing';
const TYPE = 47;

/** The mark is 20 by 20: a part of 12.5, a gap of 2 and a part of 5.5. */
export function markParts(open: number, deep: number, art?: Part['front']['art'], sides = SUN): Part[] {
  const unit = SIZE / 20;
  const left = mix(13.5, 12.5, open) * unit;
  const right = mix(6.5, 5.5, open) * unit;
  const r = mix(104, 5 * unit, open);
  const tight = unit * open;
  const loose = mix(0, 2.75 * unit, clamp(open));
  return [
    { x: -SIZE / 2 + left / 2, y: 0, w: left, h: SIZE, corners: [r, tight, tight, r], deep, front: { color: COBALT, art }, side: sides },
    { x: SIZE / 2 - right / 2, y: 0, z: 0, w: right, h: SIZE, corners: [loose, mix(r, 2.75 * unit, open), mix(r, 2.75 * unit, open), loose], deep, front: { color: COBALT }, side: sides },
  ];
}

/** Where the mark stands next to the name, and how large it is. */
const LOCK = { x: 604, y: 540, scale: 0.53 };

export function intro(ctx: CanvasRenderingContext2D): Scene {
  const name = line('Snitt', 'name', undefined, 'letter');
  let ready = false;

  cue(DIVE + 0.36, 'whoosh', { gain: -2, long: 0.8 });
  cue(OUT + 0.24, 'whoosh', { gain: -4, long: 0.6, pitch: 1.2 });
  [...WORD].forEach((_, index) => cue(OUT + 0.6 + index * 0.028, 'tick', { gain: -13, pitch: 0.8 + index * 0.06, pan: (index - 5) * 0.1 }));
  cue(SNIP, 'rise', { long: 0.85, gain: -5 });
  cue(SNIP, 'bigcut', { gain: 3 });
  cue(SNIP + 0.01, 'drop', { gain: 1 });
  [...'Snitt'].forEach((_, index) => cue(RING + 0.06 + index * 0.045, 'pop', { gain: -7, pitch: 0.9 + index * 0.14 }));
  [...'Snitt'].forEach((_, index) => cue(FALL + 0.2 + index * 0.05, 'knock', { gain: -8, pitch: 0.9 + index * 0.1 }));

  return {
    from: DIVE,
    to: MARKS,
    show(isOn) {
      name.root.style.visibility = 'hidden';
      if (isOn && !ready) {
        measure(name);
        ready = true;
      }
    },
    draw(t) {
      const inside = share(t, DIVE, 0.62, ease.travel) * (1 - share(t, OUT, 0.62, ease.travel));
      const zoom = Math.exp(mix(Math.log(CHAIN_SCALE), Math.log(9.6), inside));
      const isMark = t >= SNIP;
      const open = spring(t - SNIP, SPRING.loose);
      // Straight on while we are close, hanging again when we are back.
      const back = share(t, OUT + 0.1, 0.7, ease.travel);
      const spin = isMark ? 360 * (share(t, SNIP + 0.12, 1.15, ease.swing)) : 0;
      const sway = [Math.sin(t * 1.7) * 1.4, Math.cos(t * 1.3) * 2.2];
      const lock = share(t, FALL, 0.62, ease.travel);
      const quiet = 1 - lock * 0.55;
      const tilt = times(turn(0, 0, path(t, [[0, 0], [OUT + 0.2, 6, SPRING.heavy], [SNIP, -6, SPRING.loose], [FALL + 0.1, 0, SPRING.heavy]])), turn(mix(-10, 0, share(t, DIVE, 0.4)) - back * 13 * quiet + sway[0]! * (1 - inside), mix(0, -24, back) * quiet + spin + sway[1]! * (1 - inside)));
      // Along the word while it is large.
      const along = mix(-0.27, 0.3, share(t, DIVE + 0.34, OUT - DIVE - 0.1, ease.sine)) * inside;
      const x = mix(CHAIN_X, LOCK.x, lock) - along * SIZE * 0.82 * zoom;
      const y = mix(CHAIN_Y, LOCK.y, Math.max(share(t, DIVE, 0.62, ease.travel), 0)) + (1 - inside) * Math.sin(t * 1.9) * 5 * (1 - lock);
      const jolt = isMark ? 1 + 0.12 * Math.sin(clamp((t - SNIP) / 0.3) * Math.PI) : 1 - 0.05 * share(t, SNIP - 0.4, 0.4, ease.in);
      const pose: Pose = { x, y, turn: tilt, scale: zoom * jolt * mix(isMark ? mix(1, 0.8, share(t, SNIP + 0.12, 0.5, ease.swing)) : 1, LOCK.scale / CHAIN_SCALE, lock), whole: [SIZE, SIZE] };

      const art = (c: CanvasRenderingContext2D): void => {
        const shown = share(t, DIVE + 0.06, 0.3, ease.out);
        if (t >= SNIP - 0.02) return;
        c.font = `400 ${TYPE}px 'Snitt Wide'`;
        c.letterSpacing = '-0.9px';
        c.textAlign = 'left';
        c.textBaseline = 'alphabetic';
        c.fillStyle = '#fff';
        const whole = c.measureText(WORD).width;
        let from = -whole / 2;
        [...WORD].forEach((letter, index) => {
          const w = c.measureText(WORD.slice(0, index + 1)).width - c.measureText(WORD.slice(0, index)).width;
          // Before it goes, every letter hops.
          const hop = clamp((t - OUT - 0.52 - index * 0.028) / 0.34);
          const gone = share(t, SNIP - 0.42 + index * 0.014, 0.16, ease.in);
          c.save();
          c.translate(from + w / 2, TYPE * 0.34 - Math.sin(hop * Math.PI) * 13 - gone * 24);
          c.rotate(Math.sin(hop * Math.PI * 2) * (index % 2 ? 0.16 : -0.16));
          c.globalAlpha = shown * (1 - gone);
          c.fillText(letter, -w / 2, 0);
          c.restore();
          from += w;
        });
      };
      if (isMark) drawParts(ctx, markParts(open, 130), pose);
      else drawParts(ctx, [{ x: 0, y: 0, w: SIZE, h: SIZE, corners: [104, 104, 104, 104], deep: 130, front: { color: COBALT, art, print: 1 - inside }, side: SUN }], pose);
      if (inside > 0.5 && t < OUT + 0.4) {
        // The print would be as large as gravel here, so the picture gets its own.
        ctx.globalCompositeOperation = 'source-atop';
        drawPrint(ctx, (inside - 0.5) * 1.3);
        ctx.globalCompositeOperation = 'source-over';
      }
      const gone = (t - SNIP + 0.1) / 0.2;
      if (gone > 0 && gone < 1.6) drawBlade(ctx, pose, [SIZE * 0.175, -SIZE * 0.86, 72], [SIZE * 0.175, SIZE * 0.86, 72], gone);

      // The letters fly out around the mark, and fall into line next to it.
      const isNamed = t > RING;
      name.root.style.visibility = isNamed ? 'visible' : 'hidden';
      if (!isNamed) return;
      name.words.forEach((letter, index) => {
        const spot = name.spots[index]!;
        const home = { x: 0, y: 0 };
        const middle = { x: 780 + spot.x + spot.w / 2, y: LOCK.y };
        const angle = (-158 + index * 33 + (t - RING) * 26) * (Math.PI / 180);
        const flown = spring(t - RING - index * 0.03, SPRING.loose);
        const ring = { x: CHAIN_X + Math.cos(angle) * 560 * flown, y: LOCK.y - 0 + Math.sin(angle) * 408 * flown };
        const landed = spring(t - FALL - index * 0.045, { long: 0.5, bounce: 0.24 });
        const x = mix(ring.x - middle.x, home.x, landed);
        const y = mix(ring.y - middle.y, home.y, landed) - Math.sin(clamp((t - FALL - index * 0.045) / 0.4) * Math.PI) * 90;
        letter.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${(mix((angle * 180) / Math.PI + 90, 0, landed)).toFixed(2)}deg) scale(${(clamp(flown * 1.4) * mix(0.66, 1, landed)).toFixed(3)})`;
      });
    },
    blur: (t) => ((t > DIVE && t < DIVE + 0.7) || (t > OUT && t < OUT + 0.7) || (t > SNIP && t < FALL + 0.8) ? 8 : t < OUT ? 4 : 2),
  };
}
