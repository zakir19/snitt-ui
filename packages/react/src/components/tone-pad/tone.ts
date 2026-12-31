/**
 * What a point on the pad means, in words. It has no React in it, so a server
 * can use it to build the prompt.
 */

/** Where the dot is. Both go from -1 to 1, and 0 leaves the text as it is. */
export interface ToneValue {
  x: number;
  y: number;
}

/** The two ends of one direction, as comparatives: `['Shorter', 'Longer']`. */
export type ToneEnds = readonly [low: string, high: string];

export interface ToneEnd {
  word: string;
  /** `little` up to half way, `much` past it. */
  amount: 'little' | 'much';
}

/** Which end it leans to and how far, or nothing in the middle. */
export function toneEnd(value: number, ends: ToneEnds): ToneEnd | undefined {
  if (!value) return undefined;
  return { word: ends[value < 0 ? 0 : 1], amount: Math.abs(value) > 0.5 ? 'much' : 'little' };
}

/**
 * One English sentence to send to the model with the text, such as “Make it much
 * shorter and a little friendlier.” Empty when the dot is in the middle.
 */
export function toneInstruction({ x, y }: ToneValue, ends: { x: ToneEnds; y: ToneEnds }): string {
  const wishes = [toneEnd(y, ends.y), toneEnd(x, ends.x)].flatMap((end) =>
    end ? [`${end.amount === 'much' ? 'much' : 'a little'} ${end.word.toLowerCase()}`] : [],
  );
  return wishes.length ? `Make it ${wishes.join(' and ')}.` : '';
}
