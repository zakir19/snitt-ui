import { MARKS } from './intro.ts';
import { at, cue, type Scene } from './kit.ts';

/** The mark cut from things that can really be cut. A new one on every sixteenth. */
const COUNT = 16;
const STEP = at(0.25);
export function montage(ctx: CanvasRenderingContext2D): Scene & { ready: Promise<void> } {
  const pictures = Array.from({ length: COUNT * 2 }, () => new Image());
  const ready = Promise.all(
    pictures.map(async (picture, index) => {
      picture.src = `marks/${String(index).padStart(2, '0')}.jpg`;
      await picture.decode();
    }),
  ).then(() => undefined);
  const sounds: [Parameters<typeof cue>[1], number][] = [['knock', 1], ['thud', 1.5], ['knock', 0.7], ['thud', 1.9], ['pop', 0.8], ['tick', 1.1], ['cut', 0.9], ['chime', 1.2], ['thud', 1.3], ['cut', 1.5], ['tick', 0.8], ['pop', 0.6], ['pop', 1.3], ['knock', 1.3], ['tick', 1.4], ['knock', 1]];
  for (let index = 0; index < COUNT; index += 1) {
    const [sound, pitch] = sounds[index]!;
    cue(MARKS + index * STEP, sound, { gain: index % 4 ? -5 : -1, pitch, pan: ((index % 4) - 1.5) * 0.22 });
  }
  return {
    ready,
    from: MARKS,
    to: MARKS + COUNT * STEP,
    draw(t) {
      const gone = (t - MARKS) / STEP;
      const index = Math.min(COUNT * 2 - 1, Math.floor(gone * 2 + 1e-4));
      // Each comes a little closer while it is there.
      const s = 1.02 + 0.03 * (gone % 1);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(pictures[index]!, 960 - 960 * s, 540 - 540 * s, 1920 * s, 1080 * s);
    },
  };
}
