import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import sizes from '../sizes.json';

/** What `tools/build-docs.mjs` writes. Loaders only run at build time. */

export interface CodeToken {
  text: string;
  kind?: 'keyword' | 'string' | 'number' | 'comment' | 'function' | 'type' | 'tag' | 'attribute' | 'constant' | 'punctuation';
}

export interface Code {
  code: string;
  lines: CodeToken[][];
}

export interface CatalogEntry {
  name: string;
  title: string;
  summary: string;
  category: string;
  status: 'stable' | 'preview';
  aliases: string[];
  related: string[];
  peers: string[];
}

export interface GuideEntry {
  name: string;
  title: string;
  summary: string;
}

export interface BlockEntry {
  name: string;
  title: string;
  summary: string;
  category: string;
  /** In pixels, tall enough to show it well. */
  height: number;
  uses: string[];
}

export interface BlockData extends BlockEntry {
  files: ({ name: string } & Code)[];
}

export interface Catalog {
  version: string;
  categories: { key: string; title: string }[];
  components: CatalogEntry[];
  guides: GuideEntry[];
  blocks: BlockEntry[];
  blockCategories: { key: string; title: string }[];
}

export interface PropData {
  name: string;
  type: string;
  required: boolean;
  default?: string;
  description: string;
  deprecated?: string;
}

export interface PartData {
  name: string;
  description: string;
  props: PropData[];
  bases: string[];
}

export interface ComponentData extends CatalogEntry {
  anatomy: Code;
  /** The command and the import line, for each way to install. */
  install: { copied: Code[]; package: Code[] };
  /** How it moves, in the words of someone using it. */
  motion?: string;
  parts: PartData[];
  helpers: string[];
  examples: ({ id: string; title: string; description?: string } & Code)[];
  keyboard?: { keys: string[]; does: string }[];
  accessibility?: { handled: string[]; yours?: string[] };
  usage?: { use?: string[]; avoid?: string[] };
  uses: string[];
  isClient: boolean;
}

export interface GuideData extends GuideEntry {
  body: string;
  code: Code[];
}

export type PieceControl =
  | { type: 'range'; min: number; max: number; step: number; value: number; label?: string }
  | { type: 'text' | 'color'; value: string; label?: string }
  | { type: 'switch'; value: boolean; label?: string }
  | { type: 'choice'; options: string[]; value: string; label?: string };

export interface PieceEntry {
  name: string;
  category: string;
  title: string;
  summary: string;
  play: 'load' | 'loop' | 'hover' | 'press' | 'click' | 'scroll' | 'pointer' | 'type' | 'drag';
  mood: 'quiet' | 'loud';
  tags: string[];
  /** Height of the demo in pixels. */
  height: number;
  bleed: boolean;
  /** What it is drawn with. */
  draws: 'css' | 'canvas' | 'shader' | 'chart';
}

export interface PieceCatalog {
  version: string;
  categories: { key: string; title: string; count: number }[];
  pieces: PieceEntry[];
}

export interface PieceData extends PieceEntry {
  id: string;
  component: string;
  controls: Record<string, PieceControl>;
  parts: PartData[];
  kit: string[];
  isClient: boolean;
  source: Code;
  /** With the import that fits the way it was installed. */
  example: { copied: Code; package: Code };
  install: { copied: Code[]; package: Code[] };
}

async function read<T>(...path: string[]): Promise<T> {
  return JSON.parse(await readFile(join(process.cwd(), 'data', ...path), 'utf8')) as T;
}

let catalog: Promise<Catalog> | undefined;
export const getCatalog = (): Promise<Catalog> => (catalog ??= read<Catalog>('catalog.json'));

/** Undefined when there is no such page. Names come from the address, so they are looked up, not joined. */
export async function getComponent(name: string): Promise<ComponentData | undefined> {
  const { components } = await getCatalog();
  return components.some((item) => item.name === name) ? read<ComponentData>('components', `${name}.json`) : undefined;
}

/** Compressed, in kB. Left out for a component that was not measured yet. */
export function getSize(name: string): { own: number; shared: number } | undefined {
  const own = (sizes.components as Record<string, number>)[name];
  return own === undefined ? undefined : { own, shared: sizes.shared };
}

export async function getBlock(name: string): Promise<BlockData | undefined> {
  const { blocks } = await getCatalog();
  return blocks.some((item) => item.name === name) ? read<BlockData>('blocks', `${name}.json`) : undefined;
}

let pieces: Promise<PieceCatalog> | undefined;
export const getPieces = (): Promise<PieceCatalog> => (pieces ??= read<PieceCatalog>('pieces.json'));

export async function getPiece(category: string, name: string): Promise<PieceData | undefined> {
  const { pieces: list } = await getPieces();
  return list.some((item) => item.category === category && item.name === name) ? read<PieceData>('pieces', category, `${name}.json`) : undefined;
}

export async function getGuide(name: string): Promise<GuideData | undefined> {
  const { guides } = await getCatalog();
  return guides.some((item) => item.name === name) ? read<GuideData>('guides', `${name}.json`) : undefined;
}
