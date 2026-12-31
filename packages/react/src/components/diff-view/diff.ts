/**
 * A small line and word diff, and a reader for unified patches. It has no React
 * in it, so it also runs on a server.
 */

export type DiffOp = 'same' | 'del' | 'add';

export interface DiffLine {
  type: DiffOp;
  text: string;
  /** Line number in the old text, for lines that are in it. */
  oldNumber?: number;
  /** Line number in the new text, for lines that are in it. */
  newNumber?: number;
}

export type DiffBlock =
  /** Lines both texts have. */
  | { kind: 'same'; lines: DiffLine[] }
  /** One change, to be taken or left as a whole. */
  | { kind: 'hunk'; id: string; lines: DiffLine[] }
  /** Lines a patch leaves out, so only their number is known. */
  | { kind: 'skip'; count: number };

export interface DiffFile {
  name?: string;
  oldName?: string;
  blocks: DiffBlock[];
  added: number;
  removed: number;
}

export type DiffDecision = 'accepted' | 'rejected';

/** Changes this close together are one change. */
const JOIN = 2;
/** Past this many differences the middle is shown as replaced, so a rewrite cannot freeze the page. */
const LIMIT = 3000;

/** Myers' shortest edit script. Removals come before additions inside each change. */
export function diffSequence<T>(before: readonly T[], after: readonly T[], limit = LIMIT): DiffOp[] {
  let start = 0;
  const shortest = Math.min(before.length, after.length);
  while (start < shortest && before[start] === after[start]) start += 1;
  let end = 0;
  while (end < shortest - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end += 1;
  const middle = myers(before.slice(start, before.length - end), after.slice(start, after.length - end), limit);
  return [...Array<DiffOp>(start).fill('same'), ...ordered(middle), ...Array<DiffOp>(end).fill('same')];
}

function replaced(removed: number, added: number): DiffOp[] {
  return [...Array<DiffOp>(removed).fill('del'), ...Array<DiffOp>(added).fill('add')];
}

function myers<T>(a: readonly T[], b: readonly T[], limit: number): DiffOp[] {
  const n = a.length;
  const m = b.length;
  if (!n || !m) return replaced(n, m);
  const max = Math.min(n + m, limit);
  const offset = max + 1;
  const v = new Int32Array(2 * max + 3);
  // What each step started from, only as wide as that step can reach.
  const trace: Int32Array[] = [];
  for (let d = 0; d <= max; d += 1) {
    trace.push(v.slice(offset - d - 1, offset + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[offset + k - 1]! < v[offset + k + 1]!) ? v[offset + k + 1]! : v[offset + k - 1]! + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x += 1;
        y += 1;
      }
      v[offset + k] = x;
      if (x >= n && y >= m) return backtrack(trace, n, m);
    }
  }
  return replaced(n, m);
}

function backtrack(trace: Int32Array[], n: number, m: number): DiffOp[] {
  const ops: DiffOp[] = [];
  let x = n;
  let y = m;
  for (let d = trace.length - 1; d >= 0; d -= 1) {
    const step = trace[d]!;
    const at = (k: number): number => step[k + d + 1] ?? 0;
    const k = x - y;
    const down = k === -d || (k !== d && at(k - 1) < at(k + 1));
    const prevK = down ? k + 1 : k - 1;
    const prevX = at(prevK);
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      ops.push('same');
      x -= 1;
      y -= 1;
    }
    if (d > 0) ops.push(down ? 'add' : 'del');
    x = prevX;
    y = prevY;
  }
  return ops.reverse();
}

/** Within one change, everything removed and then everything added reads best. */
function ordered(ops: DiffOp[]): DiffOp[] {
  const out: DiffOp[] = [];
  let removed = 0;
  let added = 0;
  const flush = (): void => {
    for (const op of replaced(removed, added)) out.push(op);
    removed = added = 0;
  };
  for (const op of ops) {
    if (op === 'del') removed += 1;
    else if (op === 'add') added += 1;
    else {
      flush();
      out.push(op);
    }
  }
  flush();
  return out;
}

export function splitLines(text: string): string[] {
  if (!text) return [];
  const lines = text.split(/\r\n|\r|\n/);
  if (lines.at(-1) === '') lines.pop();
  return lines;
}

/** Sorts lines into unchanged stretches and changes. */
function toBlocks(lines: DiffLine[], id: () => string): DiffBlock[] {
  const blocks: DiffBlock[] = [];
  let same: DiffLine[] = [];
  let hunk: DiffLine[] | undefined;
  for (const line of lines) {
    if (line.type === 'same') {
      same.push(line);
      continue;
    }
    if (hunk && same.length <= JOIN) hunk.push(...same, line);
    else {
      if (same.length) blocks.push({ kind: 'same', lines: same });
      hunk = [line];
      blocks.push({ kind: 'hunk', id: id(), lines: hunk });
    }
    same = [];
  }
  if (same.length) blocks.push({ kind: 'same', lines: same });
  return blocks;
}

const count = (lines: DiffLine[], type: DiffOp): number => lines.reduce((sum, line) => sum + (line.type === type ? 1 : 0), 0);

/** Compares two texts. Changes are called `h1`, `h2` and so on, from the top. */
export function diffTexts(original: string, modified: string): DiffFile {
  const before = splitLines(original);
  const after = splitLines(modified);
  let oldNumber = 0;
  let newNumber = 0;
  const lines = diffSequence(before, after).map((type): DiffLine => {
    if (type === 'del') return { type, text: before[oldNumber]!, oldNumber: ++oldNumber };
    if (type === 'add') return { type, text: after[newNumber]!, newNumber: ++newNumber };
    oldNumber += 1;
    newNumber += 1;
    return { type, text: after[newNumber - 1]!, oldNumber, newNumber };
  });
  let hunks = 0;
  return {
    blocks: toBlocks(lines, () => `h${++hunks}`),
    added: count(lines, 'add'),
    removed: count(lines, 'del'),
  };
}

const HEADER = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

const fileName = (line: string): string | undefined => {
  const name = line.slice(4).split('\t')[0]!.trim();
  return name === '/dev/null' ? undefined : name.replace(/^[ab]\//, '');
};

/** Reads a unified diff. A patch that is still arriving gives what it has so far. */
export function parsePatch(patch: string): DiffFile[] {
  const files: (DiffFile & { end: number })[] = [];
  const lines = patch.split(/\r\n|\n/);
  let hunks = 0;
  let file: (DiffFile & { end: number }) | undefined;
  const open = (): DiffFile & { end: number } => {
    const next = { blocks: [], added: 0, removed: 0, end: 1 };
    files.push(next);
    return next;
  };
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]!;
    if (line.startsWith('--- ') && lines[index + 1]?.startsWith('+++ ')) {
      file = open();
      file.oldName = fileName(line);
      file.name = fileName(lines[index + 1]!) ?? file.oldName;
      index += 1;
      continue;
    }
    const header = HEADER.exec(line);
    if (!header) continue;
    file ??= open();
    let oldNumber = Number(header[1]);
    let newNumber = Number(header[3]);
    let oldLeft = Number(header[2] ?? 1);
    let newLeft = Number(header[4] ?? 1);
    const skipped = newNumber - file.end;
    if (skipped > 0 && newNumber > 0) file.blocks.push({ kind: 'skip', count: skipped });
    const body: DiffLine[] = [];
    // The counts say where the change ends, so a removed line of dashes is not mistaken for a new file.
    while ((oldLeft > 0 || newLeft > 0) && index + 1 < lines.length) {
      const next = lines[index + 1]!;
      const mark = next[0];
      if (mark === '\\') {
        index += 1;
        continue;
      }
      // The empty string at the very end is the last newline, not a line.
      if (mark === '-') body.push({ type: 'del', text: next.slice(1), oldNumber: oldNumber++ });
      else if (mark === '+') body.push({ type: 'add', text: next.slice(1), newNumber: newNumber++ });
      else if (mark === ' ' || (next === '' && index + 2 < lines.length))
        body.push({ type: 'same', text: next.slice(1), oldNumber: oldNumber++, newNumber: newNumber++ });
      else break;
      if (mark !== '+') oldLeft -= 1;
      if (mark !== '-') newLeft -= 1;
      index += 1;
    }
    file.end = newNumber;
    file.blocks.push(...toBlocks(body, () => `h${++hunks}`));
    file.added += count(body, 'add');
    file.removed += count(body, 'del');
  }
  return files.map(({ end: _, ...rest }) => rest);
}

/**
 * The old text with the accepted changes made. Rejected and undecided changes
 * keep the old lines.
 */
export function applyDecisions(original: string, modified: string, decisions: Readonly<Record<string, DiffDecision>>): string {
  const out: string[] = [];
  for (const block of diffTexts(original, modified).blocks) {
    if (block.kind === 'skip') continue;
    const taken = block.kind === 'hunk' && decisions[block.id] === 'accepted' ? 'add' : 'del';
    for (const line of block.lines) if (line.type === 'same' || line.type === taken) out.push(line.text);
  }
  const ends = /\n$/.test(Object.values(decisions).includes('accepted') ? modified : original);
  return out.join('\n') + (ends && out.length ? '\n' : '');
}

export interface DiffSegment {
  text: string;
  changed: boolean;
}

const WORDS = /[\p{L}\p{M}\p{N}_]+|\s+|./gu;

/**
 * Which words of a changed line are new. Nothing when the two lines have too
 * little in common, because then marking words only adds noise.
 */
export function diffWords(before: string, after: string): [DiffSegment[], DiffSegment[]] | undefined {
  if (before.length > 1000 || after.length > 1000) return undefined;
  const a: string[] = before.match(WORDS) ?? [];
  const b: string[] = after.match(WORDS) ?? [];
  const sides: [DiffSegment[], DiffSegment[]] = [[], []];
  let i = 0;
  let j = 0;
  let shared = 0;
  const push = (side: 0 | 1, text: string, changed: boolean): void => {
    const last = sides[side].at(-1);
    if (last && last.changed === changed) last.text += text;
    else sides[side].push({ text, changed });
  };
  for (const op of diffSequence(a, b)) {
    if (op === 'del') push(0, a[i++]!, true);
    else if (op === 'add') push(1, b[j++]!, true);
    else {
      if (a[i]!.trim()) shared += a[i]!.length;
      push(0, a[i++]!, false);
      push(1, b[j++]!, false);
    }
  }
  const longest = Math.max(before.replace(/\s/g, '').length, after.replace(/\s/g, '').length);
  return shared >= longest * 0.3 ? sides : undefined;
}
