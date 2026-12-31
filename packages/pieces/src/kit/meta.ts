/** What the gallery, the registry and the search know about a piece. */

export const CATEGORIES = {
  text: 'Text',
  buttons: 'Buttons',
  backgrounds: 'Backgrounds',
  cards: 'Cards',
  charts: 'Charts',
  controls: 'Controls',
  navigation: 'Navigation',
  loaders: 'Loaders',
  feedback: 'Feedback',
  numbers: 'Numbers and time',
  images: 'Images',
  scroll: 'Scroll scenes',
  pointer: 'Pointer',
  icons: 'Icons',
  frames: 'Frames and edges',
  lists: 'Lists and grids',
  transitions: 'Transitions',
  sections: 'Sections',
  objects: 'Objects',
  data: 'Small data',
} as const;

export type Category = keyof typeof CATEGORIES;

/** What sets it in motion. The film tool uses this to know what to do. */
export type Play = 'load' | 'loop' | 'hover' | 'press' | 'click' | 'scroll' | 'pointer' | 'type' | 'drag';

export type Control =
  | { type: 'range'; min: number; max: number; step: number; value: number; label?: string }
  | { type: 'text'; value: string; label?: string }
  | { type: 'color'; value: string; label?: string }
  | { type: 'switch'; value: boolean; label?: string }
  | { type: 'choice'; options: readonly string[]; value: string; label?: string };

/** Quiet pieces suit a product someone uses all day. Loud ones are for a page that has to be remembered. */
export type Mood = 'quiet' | 'loud';

export interface PieceMeta {
  /** Two or three plain words, sentence case. Nobody else has this name. */
  title: string;
  /** One sentence: what you see happen, and what makes it happen. */
  summary: string;
  play: Play;
  mood: Mood;
  /** How many clicks or presses show the whole idea. One when left out. */
  times?: number;
  /**
   * What the film tool does instead, when the first control is not the one that
   * matters: `['click:Send', 'wait:1500', 'click:Undo']` or `['drag:200,0']`.
   * All steps are listed at the top of `tools/pieces.mjs`.
   */
  film?: readonly string[];
  /** Three to six words people search for. */
  tags: readonly string[];
  /** Props the demo accepts, shown as controls beside it. */
  controls?: Readonly<Record<string, Control>>;
  /** Height of the demo in pixels. 280 when left out. */
  height?: number;
  /** True for something that fills its frame edge to edge, like a background. */
  bleed?: boolean;
}
