import { COBALT, SUN } from './chain.ts';
import { WALL } from './chat.tsx';
import { at, chance, clamp, cue, ease, mix, share, spring, SPRING, type Scene } from './kit.ts';
import { drawParts, times, turn, type Corners, type Part, type Pose } from './solid.ts';
import { caption, layer } from './words.ts';

/**
 * Every component there is, on one block. Each piece carries the picture of a component as it
 * runs. The chat from the scene before is one of them. Then all of it goes back into the block.
 */
export const FOLD = at(67.75);
export const WORDS = at(70);
const ROW = 190;
const GAP = 8;
const SIDES = [COBALT, COBALT, SUN, COBALT, '#e85a12', COBALT, '#c8143f', COBALT, '#0f766e', '#f49ac1', COBALT, '#8b3fd1'];

interface Tile {
  image: HTMLImageElement;
  small?: ImageBitmap;
  x: number;
  y: number;
  w: number;
  iw: number;
  ih: number;
  isChat: boolean;
  tone: string;
  side: string;
  late: number;
}

/** Where the chat card is in the last picture of the scene before. Written by `render.mjs chat`. */
interface Shot {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function wall(ctx: CanvasRenderingContext2D): Scene & { ready: () => Promise<void> } {
  // Under the canvas, because the wall is drawn on it.
  const sky = layer('layer sky');
  sky.parentElement!.prepend(sky);
  const words = [caption('164 React components.', at(65.45), at(67.6)), caption('One block.', at(68.05), at(69.85))];
  sky.style.visibility = 'hidden';
  let tiles: Tile[] = [];
  let shot: Shot = { x: 690, y: 200, w: 1229, h: 730 };
  let size: [number, number] = [3300, 1900];

  cue(WALL + 0.32, 'whoosh', { gain: -1, long: 0.9 });
  for (let index = 0; index < 26; index += 1) cue(WALL + 0.12 + index * 0.046, 'tick', { gain: -8 - chance(index) * 5, pitch: 0.7 + chance(index + 9) * 0.9, pan: chance(index + 40) * 1.6 - 0.8 });
  for (let index = 0; index < 5; index += 1) cue(at(65.5) + index * 0.07, 'knock', { gain: -9 + index, pitch: 0.8 + index * 0.1, pan: -0.6 + index * 0.3 });
  cue(FOLD + 0.32, 'shut', { gain: 0 });
  cue(FOLD + 0.36, 'thud', { gain: 1, pitch: 0.8 });

  const load = async (path: string): Promise<HTMLImageElement> => {
    const image = new Image();
    image.src = path;
    await image.decode();
    return image;
  };

  const ready = async (): Promise<void> => {
    const list = (await (await fetch('wall/list.json')).json()) as { name: string; w: number; h: number; tone: string }[];
    const own = await fetch('wall/chat.json').catch(() => undefined);
    if (own?.ok) shot = (await own.json()) as Shot;
    const pictures = await Promise.all(list.map(({ name }) => load(`wall/${name}.png`)));
    const chat = own?.ok ? await load('wall/chat.png') : undefined;
    // Small and large mixed, the same way every time.
    const order = list.map((item, index) => ({ ...item, image: pictures[index]!, key: chance(index + 3) })).sort((a, b) => a.key - b.key);
    const wish = order.map(({ w, h, image, tone }) => {
      const scale = Math.min(0.86, (ROW - 30) / h, 380 / w);
      return { image, tone, iw: w * scale, ih: h * scale, w: clamp(w * scale + 30, 104, 430), isChat: false };
    });
    const middle = { image: chat ?? pictures[0]!, tone: '#ffffff', iw: 0, ih: ROW, w: (ROW * shot.w) / shot.h, isChat: true };
    middle.iw = middle.w;
    const all = wish.reduce((sum, { w }) => sum + w + GAP, middle.w + GAP);
    const rows = Math.round(Math.sqrt((all * 0.56) / (ROW + GAP)));
    const width = all / rows;
    const lines: (typeof wish)[] = [];
    let line: typeof wish = [];
    let long = 0;
    wish.splice(Math.round(wish.length * 0.49), 0, middle);
    for (const item of wish) {
      if (long + item.w / 2 > width && lines.length < rows - 1) {
        lines.push(line);
        [line, long] = [[], 0];
      }
      line.push(item);
      long += item.w + GAP;
    }
    lines.push(line);
    size = [width, rows * (ROW + GAP) - GAP];
    tiles = lines.flatMap((row, index) => {
      const spare = width - GAP * (row.length - 1);
      const fixed = row.find(({ isChat }) => isChat)?.w ?? 0;
      const grow = (spare - fixed) / (row.reduce((sum, { w }) => sum + w, 0) - fixed);
      let x = -width / 2;
      return row.map((item, place): Tile => {
        const w = item.isChat ? item.w : item.w * grow;
        const tile = { ...item, w, x: x + w / 2, y: -size[1] / 2 + index * (ROW + GAP) + ROW / 2, side: SIDES[(index * 5 + place * 7) % SIDES.length]!, late: 0 };
        x += w + GAP;
        return tile;
      });
    });
    const home = tiles.find(({ isChat }) => isChat)!;
    for (const tile of tiles) tile.late = Math.hypot(tile.x - home.x, (tile.y - home.y) * 1.3) / 2600;
    await Promise.all(
      tiles.map(async (tile) => {
        tile.small = await createImageBitmap(tile.image, { resizeWidth: Math.max(1, Math.round(tile.iw * 0.72)), resizeHeight: Math.max(1, Math.round(tile.ih * 0.72)), resizeQuality: 'high' });
      }),
    );
  };

  return {
    ready,
    from: WALL,
    to: WORDS,
    show(isOn) {
      sky.style.visibility = isOn ? 'visible' : 'hidden';
      if (!isOn) words.forEach((draw) => draw(-1));
    },
    draw(t) {
      const home = tiles.find(({ isChat }) => isChat);
      if (!home) return;
      const out = share(t, WALL, at(3.1), ease.travel);
      const near = shot.h / ROW;
      const far = 1400 / size[0];
      // Close enough to see what they are at first, and all of it a little later.
      const rest = 1 + 1.3 * (1 - share(t, WALL + at(1.9), at(2.2), ease.swing));
      const fold = share(t, FOLD, 0.42, ease.swing);
      const shut = share(t, FOLD - 0.1, 0.25, ease.swing);
      /** From here on the pieces are one: nothing is left between them. */
      const isOne = t >= FOLD + 0.16;
      const zoom = Math.exp(mix(Math.log(near), Math.log(far * rest), out));
      const lean = clamp(out * 1.25);
      const slow = t - WALL;
      const tilt = times(turn(0, 0, mix(0, 8, lean) * (1 - fold) + fold * 7), turn(mix(0, -34, lean) * (1 - fold) - fold * 14, (mix(0, -26, lean) + slow * 3.2 * lean) * (1 - fold) - fold * 26));
      sky.style.opacity = String(1 - share(t, WALL + 0.1, 0.8, ease.sine));
      // The piece that was the chat stays where it was, and the camera goes back from it.
      const hx = mix(shot.x + shot.w / 2, 960, out) - home.x * zoom * (1 - out);
      const hy = mix(shot.y + shot.h / 2, mix(446 - 42 * (1 - fold), 520, clamp(rest - 1)), out) - home.y * zoom * (1 - out);
      const goal = 480 * 1.13;
      const whole: [number, number] = [mix(size[0], goal / far, fold), mix(size[1], goal / far, fold)];
      const squeeze = [whole[0] / size[0], whole[1] / size[1]];
      const pose: Pose = { x: hx, y: hy + Math.sin(t * 1.9) * 5 * lean, turn: tilt, scale: zoom, whole };
      if (isOne) {
        const r = mix(34, (104 * (goal / 480)) / far, fold);
        const pop = 1 + 0.06 * Math.sin(clamp((t - FOLD - 0.4) / 0.26) * Math.PI);
        drawParts(ctx, [{ x: 0, y: 0, w: whole[0], h: whole[1], corners: [r, r, r, r], deep: mix(88, 147 / far, fold), front: { color: COBALT }, side: SUN }], { ...pose, scale: pose.scale * pop });
      } else {
        const beat = at(65.5);
        const parts = tiles.map((tile): Part => {
          const came = tile.isChat ? 1 : spring(t - WALL - 0.08 - tile.late, SPRING.loose);
          // A wave runs through the block once.
          const wave = Math.sin(clamp((t - beat - (tile.x + size[0] / 2) / 5200) / 0.42) * Math.PI);
          const w = (tile.w + GAP * shut) * squeeze[0]!;
          const h = (ROW + GAP * shut) * squeeze[1]!;
          const isEdge = [tile.x - tile.w / 2 < -size[0] / 2 + 2, tile.x + tile.w / 2 > size[0] / 2 - 2, tile.y - ROW / 2 < -size[1] / 2 + 2, tile.y + ROW / 2 > size[1] / 2 - 2];
          const r = mix(34, (104 * (goal / 480)) / far, fold);
          const tight = mix(18, 5, clamp(out * 1.6)) * (1 - shut);
          const corners: Corners = [isEdge[0] && isEdge[2] ? r : tight, isEdge[1] && isEdge[2] ? r : tight, isEdge[1] && isEdge[3] ? r : tight, isEdge[0] && isEdge[3] ? r : tight];
          if (tile.isChat) corners.forEach((_, index) => (corners[index] = mix((28 * 1.92) / near, corners[index]!, clamp(out * 2))));
          const picture = zoom > 0.9 ? tile.image : (tile.small ?? tile.image);
          return {
            x: tile.x * squeeze[0]!, y: tile.y * squeeze[1]!, z: (1 - clamp(came, 0, 1.2)) * 260 + wave * 120, w, h, corners,
            deep: mix(mix(4, 88, clamp(out * 1.5)), 147 / far, fold), scale: tile.isChat ? 1 : clamp(came, 0, 1.1),
            side: shut > 0.35 ? (isEdge.some(Boolean) ? SUN : COBALT) : tile.side,
            front: {
              color: tile.tone,
              print: shut,
              paint: { color: COBALT, far: share(t, FOLD - 0.24, 0.36, ease.sine) },
              art: shut > 0.6 ? undefined : (c) => {
                c.globalAlpha = 1 - share(t, FOLD - 0.24, 0.2, ease.linear);
                c.imageSmoothingQuality = 'high';
                c.drawImage(picture, -tile.iw / 2, -tile.ih / 2, tile.iw, tile.ih);
                c.globalAlpha = 1;
              },
            },
          };
        });
        drawParts(ctx, parts, pose);
      }
      words.forEach((draw) => draw(t));
    },
    blur: (t) => (t < WALL + at(3.2) || (t > FOLD - 0.3 && t < FOLD + 0.7) ? 8 : 2),
  };
}
