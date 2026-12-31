/** Example files for Nordlund & Co. Replace them with what your storage returns. */

export type FileKind = 'folder' | 'image' | 'pdf' | 'sheet' | 'text' | 'other';

export interface Entry {
  id: string;
  /** The folder it is in. `null` only for the top folder. */
  parent: string | null;
  kind: FileKind;
  name: string;
  /** Bytes. Folders count what is in them. */
  size: number;
  /** ISO date. */
  changed: string;
  by: string;
  /** The picture itself, for images. */
  src?: string;
  /** What the picture shows. */
  about?: string;
}

export const ROOT = 'root';
export const TODAY = '2026-06-10';
/** Gigabytes used before anything is added here, and the size of the plan. */
export const USED = 6.4;
export const PLAN = 10;

type Scene = 'ridge' | 'jacket' | 'pack' | 'tent' | 'socks' | 'boots';

/** Stands in for a photo, so the block works without any files. */
function photo(scene: Scene, [back, main, dark, light]: string[]): string {
  const shapes: Record<Scene, string> = {
    ridge: `<circle cx="850" cy="260" r="80" fill="${light}"/><path d="M0 640 340 280 590 560 800 380 1200 700V900H0Z" fill="${main}"/><path d="M0 730 280 540 640 780 900 620 1200 790V900H0Z" fill="${dark}"/>`,
    jacket: `<ellipse cx="600" cy="780" rx="300" ry="30" fill="${light}"/><path d="M480 170 600 230 720 170 870 260 960 600 860 630 800 420V760H400V420L340 630 240 600 330 260Z" fill="${main}"/><path d="M480 170 600 230 720 170 660 130H540ZM588 230h24v530h-24Z" fill="${dark}"/>`,
    pack: `<ellipse cx="600" cy="790" rx="270" ry="30" fill="${light}"/><path d="M500 220q0-100 100-100t100 100h-50q0-55-50-55t-50 55Z" fill="${dark}"/><rect x="390" y="200" width="420" height="580" rx="130" fill="${main}"/><rect x="460" y="500" width="280" height="220" rx="55" fill="${dark}"/>`,
    tent: `<circle cx="300" cy="220" r="60" fill="${light}"/><path d="M0 700H1200V900H0Z" fill="${light}"/><path d="M250 700 600 260 950 700Z" fill="${main}"/><path d="M600 260 720 700H480Z" fill="${dark}"/>`,
    socks: `<path d="M420 150h170v370q0 60-45 100L400 750q-60 50-115-5t0-115l135-130Z" fill="${main}"/><path d="M690 150h170v370q0 60-45 100L670 750q-60 50-115-5t0-115l135-130Z" fill="${dark}"/><path d="M420 150h170v70H420ZM690 150h170v70H690Z" fill="${light}"/>`,
    boots: `<ellipse cx="610" cy="760" rx="360" ry="30" fill="${light}"/><path d="M380 230h230v250q0 60 90 80l170 40q60 20 60 100v20H330V500Z" fill="${main}"/><path d="M325 720h610v40H325Z" fill="${dark}"/>`,
  };
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900" viewBox="0 0 1200 900"><rect width="1200" height="900" fill="${back}"/>${shapes[scene]}</svg>`,
  )}`;
}

const folder = (id: string, parent: string, name: string, changed: string, by: string): Entry => ({ id, parent, kind: 'folder', name, size: 0, changed, by });
const file = (id: string, parent: string, kind: FileKind, name: string, size: number, changed: string, by: string): Entry => ({ id, parent, kind, name, size, changed, by });
const image = (id: string, parent: string, name: string, size: number, changed: string, by: string, src: string, about: string): Entry => ({
  ...file(id, parent, 'image', name, size, changed, by),
  src,
  about,
});

export const ENTRIES: Entry[] = [
  folder('photos', ROOT, 'Product photos', '2026-06-09', 'Maja Lindqvist'),
  folder('prices', ROOT, 'Price lists', '2026-05-28', 'Aksel Berg'),
  folder('invoices', ROOT, 'Invoices', '2026-06-08', 'Noor Haddad'),
  folder('brand', ROOT, 'Brand', '2026-03-12', 'Jonas Ek'),
  file('handbook', ROOT, 'text', 'How we name files.txt', 3_200, '2026-02-03', 'Maja Lindqvist'),
  folder('spring', 'photos', 'Spring 2027 samples', '2026-06-04', 'Jonas Ek'),
  image('p1', 'photos', 'Fjäll shell, studio.jpg', 2_400_000, '2026-06-09', 'Maja Lindqvist', photo('jacket', ['gainsboro', 'darkslategray', 'black', 'silver']), 'A dark green shell jacket on a grey backdrop'),
  image('p2', 'photos', 'Kebnekaise ridge.jpg', 3_900_000, '2026-06-07', 'Jonas Ek', photo('ridge', ['lightsteelblue', 'slategray', 'darkslategray', 'lightyellow']), 'A mountain ridge in morning light'),
  image('p3', 'photos', 'Trail pack 28 l.jpg', 1_800_000, '2026-06-05', 'Maja Lindqvist', photo('pack', ['wheat', 'sienna', 'saddlebrown', 'tan']), 'A brown 28 litre backpack'),
  image('p4', 'photos', 'Camp at dusk.jpg', 4_600_000, '2026-06-02', 'Jonas Ek', photo('tent', ['mediumpurple', 'coral', 'indianred', 'darkslateblue']), 'A red tent at dusk'),
  image('p5', 'photos', 'Merino socks, pair.jpg', 960_000, '2026-05-29', 'Noor Haddad', photo('socks', ['mistyrose', 'indianred', 'maroon', 'seashell']), 'Two red wool socks'),
  image('p6', 'photos', 'Leather boots, side.jpg', 2_100_000, '2026-05-21', 'Aksel Berg', photo('boots', ['lightgray', 'peru', 'saddlebrown', 'darkgray']), 'A leather hiking boot from the side'),
  image('s1', 'spring', 'Anorak, moss.jpg', 2_200_000, '2026-06-04', 'Jonas Ek', photo('jacket', ['beige', 'olivedrab', 'darkolivegreen', 'tan']), 'A moss green anorak'),
  image('s2', 'spring', 'Day pack, sky.jpg', 1_700_000, '2026-06-04', 'Jonas Ek', photo('pack', ['aliceblue', 'steelblue', 'darkslateblue', 'lightsteelblue']), 'A blue day pack'),
  file('pr1', 'prices', 'sheet', 'Wholesale prices 2027.xlsx', 84_000, '2026-05-28', 'Aksel Berg'),
  file('pr2', 'prices', 'pdf', 'Retail price list, summer.pdf', 420_000, '2026-04-14', 'Aksel Berg'),
  file('i1', 'invoices', 'pdf', 'Invoice 1042, Lindqvist.pdf', 118_000, '2026-06-08', 'Noor Haddad'),
  file('i2', 'invoices', 'pdf', 'Invoice 1041, Berg.pdf', 96_000, '2026-06-03', 'Noor Haddad'),
  file('b1', 'brand', 'pdf', 'Logo and colours.pdf', 2_900_000, '2026-03-12', 'Jonas Ek'),
  file('b2', 'brand', 'other', 'Logo files.zip', 14_800_000, '2026-03-12', 'Jonas Ek'),
];
