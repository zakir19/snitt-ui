/**
 * What the docs, the registry, llms.txt and the test suite know about a
 * component. It lives next to the component and never ships in the package.
 */
export const CATEGORIES = {
  actions: 'Actions',
  forms: 'Forms',
  dates: 'Dates and times',
  selection: 'Selection',
  overlays: 'Overlays',
  navigation: 'Navigation',
  feedback: 'Feedback',
  data: 'Data display',
  collections: 'Tables and collections',
  layout: 'Layout',
  charts: 'Charts',
  ai: 'AI',
  motion: 'Motion',
  utilities: 'Utilities',
} as const;

export type Category = keyof typeof CATEGORIES;

export interface ExampleMeta {
  /** File name in `examples/`, without the extension. */
  id: string;
  title: string;
  /** One or two sentences on when to use this. */
  description?: string;
}

export interface KeyboardMeta {
  /** One entry per key or combination, for example `['Shift', 'Tab']`. */
  keys: string[];
  does: string;
}

export interface ComponentMeta {
  title: string;
  category: Category;
  /** One sentence that says what it is for. Used everywhere the component is listed. */
  summary: string;
  /** Names other libraries use for the same thing, so search finds it. */
  aliases?: string[];
  /** `preview` means the API may still change in a minor release. */
  status?: 'stable' | 'preview';
  /** The shortest complete composition, as JSX. */
  anatomy: string;
  /** Exported components to document, in reading order. */
  parts: string[];
  /**
   * How it moves, for the person using it. One or two short sentences: what
   * they do, and what answers. No spring names or milliseconds.
   */
  motion?: string;
  /** The first example is the one shown at the top of the page. */
  examples: [ExampleMeta, ...ExampleMeta[]];
  keyboard?: KeyboardMeta[];
  /** What the component handles, and what is left to the person using it. */
  accessibility?: { handled: string[]; yours?: string[] };
  /** Plain guidance on choosing it, or something else. */
  usage?: { use?: string[]; avoid?: string[] };
  /** Folder names of related components. */
  related?: string[];
}

export function defineMeta(meta: ComponentMeta): ComponentMeta {
  return meta;
}

export const BLOCK_CATEGORIES = {
  app: 'Apps and dashboards',
  forms: 'Forms and settings',
  ai: 'AI and agents',
  shop: 'Shops',
  site: 'Websites',
} as const;

export interface BlockMeta {
  title: string;
  category: keyof typeof BLOCK_CATEGORIES;
  /** One sentence on what the screen is for. */
  summary: string;
  /** How tall the preview has to be to show it well, in pixels. */
  height: number;
}

export function defineBlock(meta: BlockMeta): BlockMeta {
  return meta;
}
