/** Putting one answer together from pieces of several. Plain data, no React. */

export interface SplicePiece {
  /** Tells the pieces apart, across all answers. */
  id: string;
  text: string;
  /**
   * What the piece is for, such as `greeting`. Your answer holds one of each, so
   * taking the greeting from another answer replaces the one you had.
   */
  part?: string;
}

export interface SpliceAnswer {
  id: string;
  /** Who wrote it: a model, or “Friendlier”. */
  name: string;
  pieces: readonly SplicePiece[];
}

const find = (answers: readonly SpliceAnswer[], id: string): SplicePiece | undefined => {
  for (const answer of answers) {
    const piece = answer.pieces.find((item) => item.id === id);
    if (piece) return piece;
  }
  return undefined;
};

/** Takes a piece, or gives it back when it was taken. */
export function togglePiece(answers: readonly SpliceAnswer[], value: readonly string[], id: string): string[] {
  if (value.includes(id)) return value.filter((item) => item !== id);
  const part = find(answers, id)?.part;
  if (!part) return [...value, id];

  const partOf = (item: string): string | undefined => find(answers, item)?.part;
  const same = value.findIndex((item) => partOf(item) === part);
  if (same >= 0) return value.map((item, index) => (index === same ? id : item));

  // The parts have an order of their own: the one the answers put them in.
  const parts = [...new Set(answers.flatMap((answer) => answer.pieces.map((piece) => piece.part)))];
  const rank = (item: string | undefined): number => parts.indexOf(item);
  const before = value.findIndex((item) => partOf(item) !== undefined && rank(partOf(item)) > rank(part));
  return before < 0 ? [...value, id] : value.toSpliced(before, 0, id);
}

/** The finished answer as text, with an empty line between the pieces. */
export function spliceText(answers: readonly SpliceAnswer[], value: readonly string[], between = '\n\n'): string {
  return value.flatMap((id) => find(answers, id)?.text ?? []).join(between);
}
