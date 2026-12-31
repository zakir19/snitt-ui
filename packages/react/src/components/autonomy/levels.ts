/**
 * Where the cuts are, as plain data. No React in here, so a server can ask the
 * same question before it lets an agent act.
 */

export const LEVELS = ['alone', 'ask', 'never'] as const;

/** `alone`: it just does it. `ask`: it asks first. `never`: it is not allowed. */
export type AutonomyLevel = (typeof LEVELS)[number];

/** The ids of the actions at each level, in order. It fits in JSON as it is. */
export interface AutonomyValue {
  alone: readonly string[];
  ask: readonly string[];
  /** Leave it out, and there is only one cut. */
  never?: readonly string[];
}

/** Which level an action is at. One that is in none of the lists has to ask. */
export function levelOf(value: AutonomyValue, id: string): AutonomyLevel {
  return LEVELS.find((level) => value[level]?.includes(id)) ?? 'ask';
}

/** Leaves out what no longer exists, and puts what is new where it has to ask. */
export function complete(value: AutonomyValue, ids: readonly string[]): AutonomyValue {
  const seen = new Set<string>();
  const known = (list: readonly string[] = []): string[] =>
    list.filter((id) => {
      const fits = ids.includes(id) && !seen.has(id);
      seen.add(id);
      return fits;
    });
  const alone = known(value.alone);
  const ask = known(value.ask);
  const never = value.never ? known(value.never) : undefined;
  const fresh = ids.filter((id) => !seen.has(id));
  return { alone, ask: [...ask, ...fresh], ...(never ? { never } : null) };
}

/**
 * Moves the cut below `above` past one action. With `down` that action comes
 * into the list above it. Nothing changes at the end of the list or at an action
 * that is fixed.
 */
export function crossCut(value: AutonomyValue, above: AutonomyLevel, down: boolean, isFixed: (id: string) => boolean): AutonomyValue {
  const below = LEVELS[LEVELS.indexOf(above) + 1]!;
  const upper = value[above] ?? [];
  const lower = value[below] ?? [];
  const id = down ? lower[0] : upper.at(-1);
  if (id === undefined || isFixed(id)) return value;
  return down
    ? { ...value, [above]: [...upper, id], [below]: lower.slice(1) }
    : { ...value, [above]: upper.slice(0, -1), [below]: [id, ...lower] };
}

/** Puts one action at another level, on the side of the list it comes from. */
export function moveTo(value: AutonomyValue, id: string, level: AutonomyLevel): AutonomyValue {
  const from = levelOf(value, id);
  if (from === level) return value;
  const down = LEVELS.indexOf(level) > LEVELS.indexOf(from);
  const rest = (list: readonly string[] = []): string[] => list.filter((item) => item !== id);
  const target = value[level] ?? [];
  return { ...value, [from]: rest(value[from]), [level]: down ? [id, ...target] : [...target, id] };
}
