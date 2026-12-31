/** Flat drawings that stand in for your own product photos, one set per colour. */
export interface Colour {
  id: string;
  name: string;
  /** Painted into the drawing and the swatch. */
  paint: string;
}

export const COLOURS: Colour[] = [
  { id: 'moss', name: 'Moss', paint: 'darkolivegreen' },
  { id: 'rust', name: 'Rust', paint: 'sienna' },
  { id: 'night', name: 'Night', paint: 'darkslateblue' },
  { id: 'sand', name: 'Sand', paint: 'tan' },
];

const shade = (d: string, strength: number): string => `<path d="${d}" fill="black" opacity="${strength}"/>`;
const stitch = (d: string, width = 3): string =>
  `<path d="${d}" fill="none" stroke="black" stroke-opacity="0.45" stroke-width="${width}" stroke-linecap="round"/>`;

const BODY = 'M222 172 268 152 332 152 378 172 392 300 404 502Q300 516 196 502L208 300Z';
const LEFT = 'M222 172C190 180 176 196 168 222L122 436 176 450 222 282Z';
const RIGHT = 'M378 172C410 180 424 196 432 222L478 436 424 450 378 282Z';
const CUFFS = 'M128 410 182 424 176 450 122 436ZM472 410 418 424 424 450 478 436Z';

function jacket(paint: string, back: boolean): string {
  const fill = (d: string) => `<path d="${d}" fill="${paint}"/>`;
  const front = [
    // Collar, open hood behind it, zip, chest pocket and hand pockets.
    fill('M246 160C232 74 368 74 354 160L326 186H274Z'),
    shade('M264 154C262 106 338 106 336 154L316 176H284Z', 0.3),
    fill(BODY),
    fill('M268 152 300 190 332 152 340 176 300 214 260 176Z'),
    shade('M268 152 300 190 332 152 340 176 300 214 260 176Z', 0.12),
    stitch('M300 196V504', 6),
    '<rect x="294" y="214" width="12" height="26" rx="4" fill="gainsboro"/>',
    stitch('M322 262 368 250', 5),
    stitch('M240 372 224 444M360 372 376 444', 5),
  ];
  const rear = [
    fill(BODY),
    stitch('M218 236Q300 268 382 236'),
    fill('M244 160C232 66 368 66 356 160C350 214 328 244 300 246C272 244 250 214 244 160Z'),
    shade('M244 160C232 66 368 66 356 160C350 214 328 244 300 246C272 244 250 214 244 160Z', 0.1),
    stitch('M300 84V242'),
  ];
  return [
    fill(LEFT),
    fill(RIGHT),
    shade(LEFT + RIGHT, 0.14),
    ...(back ? rear : front),
    shade(CUFFS, 0.3),
    shade('M198 478Q300 494 402 478L404 502Q300 516 196 502Z', 0.2),
  ].join('');
}

export type View = 'front' | 'back' | 'hood' | 'pocket';

export const VIEWS: { id: View; alt: string; caption: string; box: string }[] = [
  { id: 'front', alt: 'from the front', caption: 'Two hand pockets above the hip belt', box: '80 50 440 500' },
  { id: 'back', alt: 'from the back', caption: 'A yoke seam keeps the shoulders dry under a pack', box: '90 60 420 480' },
  { id: 'hood', alt: 'close up of the hood', caption: 'The hood fits over a helmet', box: '210 68 180 180' },
  { id: 'pocket', alt: 'close up of the chest pocket', caption: 'A chest pocket for a map or a phone', box: '272 204 126 126' },
];

export function photo(view: View, paint: string): string {
  const { box } = VIEWS.find((entry) => entry.id === view)!;
  const [x, y, width, height] = box.split(' ').map(Number) as [number, number, number, number];
  // The picture is square, so the backdrop has to reach past the narrow side.
  const size = Math.max(width, height);
  const square = `${x - (size - width) / 2} ${y - (size - height) / 2} ${size} ${size}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="${square}"><rect x="-200" y="-200" width="1000" height="1000" fill="gainsboro"/><ellipse cx="300" cy="522" rx="150" ry="9" fill="black" opacity="0.1"/>${jacket(paint, view === 'back')}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
