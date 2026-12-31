import { Lexer, type Token, type TokensList } from 'marked';

const NAMED: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00A0',
  copy: '©',
  reg: '®',
  trade: '™',
  hellip: '…',
  ndash: '–',
  mdash: '—',
  times: '×',
  larr: '←',
  rarr: '→',
  colon: ':',
  tab: '\t',
  newline: '\n',
};

/** Character references such as `&amp;`, which React would show as written. */
export function decode(text: string): string {
  if (!text.includes('&')) return text;
  return text.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (name.startsWith('#')) {
      const code = name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return NAMED[name.toLowerCase()] ?? whole;
  });
}

const BASE = 'https://relative.invalid';

export interface SafeUrl {
  href: string;
  /** Undefined for an address on this site. */
  origin: string | undefined;
}

/**
 * An address that is safe to put in the page, or nothing. It is parsed the way
 * the browser would, and written back out in the parsed form, so there is no
 * second reading of it that could differ.
 */
export function safeUrl(raw: string, kind: 'link' | 'image'): SafeUrl | undefined {
  const value = decode(raw).trim();
  if (!value) return undefined;
  if (value.startsWith('#')) return kind === 'link' ? { href: value, origin: undefined } : undefined;
  let url: URL;
  try {
    url = new URL(value, BASE);
  } catch {
    return undefined;
  }
  if (url.origin === BASE) {
    // `/.//host` is read as a path here and as another host once written out.
    if (url.pathname.startsWith('//')) return undefined;
    return { href: `${url.pathname}${url.search}${url.hash}`, origin: undefined };
  }
  if (url.protocol === 'https:' || url.protocol === 'http:') return { href: url.href, origin: url.origin };
  if (kind === 'link' && (url.protocol === 'mailto:' || url.protocol === 'tel:')) return { href: url.href, origin: undefined };
  // Pictures that are their own content fetch nothing, so they leak nothing.
  if (kind === 'image' && /^data:image\/(?:png|jpeg|gif|webp|avif);base64,/i.test(url.href)) {
    return { href: url.href, origin: undefined };
  }
  return undefined;
}

export function originAllowed(origin: string | undefined, allowed: readonly string[]): boolean {
  if (origin === undefined || allowed.includes('*')) return true;
  return allowed.some((entry) => {
    try {
      return new URL(entry).origin === origin;
    } catch {
      return false;
    }
  });
}

/** Tables need their row of dashes before they are tables. Until then they are held back. */
function holdTable(text: string): string {
  const lines = text.split('\n');
  let start = lines.length;
  while (start > 0 && lines[start - 1]?.trimStart().startsWith('|')) start -= 1;
  if (start === lines.length) return text;
  const rows = lines.slice(start);
  const cells = (row: string): number => row.trim().replace(/^\||\|$/g, '').split('|').length;
  const rule = rows[1]?.trim();
  const ruled = rule !== undefined && /^\|?(\s*:?-+:?\s*\|)+\s*(:?-+:?)?\s*$/.test(rule) && cells(rule) >= cells(rows[0] ?? '');
  return ruled ? text : lines.slice(0, start).join('\n');
}

/**
 * Makes the end of a text that is still arriving read well: what is half
 * written is closed, or held back until the rest is there.
 */
export function complete(source: string): string {
  let fence: string | undefined;
  for (const line of source.split('\n')) {
    const mark = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (!mark) continue;
    if (!fence) fence = mark;
    else if (mark[0] === fence[0] && mark.length >= fence.length) fence = undefined;
  }
  // Inside code everything is literal. Only a closing fence that is half there goes.
  if (fence) return source.replace(/\n {0,3}[`~]{1,2}$/, '');

  let text = source;
  if (!text.endsWith('\n')) {
    // A marker alone on the last line: a list, heading, rule or quote that has no words yet.
    text = text.replace(/(^|\n)[ \t]*(?:[-*+]|\d{1,9}[.)]|#{1,6}|>+|={1,}|-{2,}|`{1,3}|\*{2,}|_{2,}|~{2,})[ \t]*$/, '$1');
  }
  text = holdTable(text.replace(/\n$/, ''));

  const at = text.lastIndexOf('\n\n') + 1;
  const head = text.slice(0, at);
  let tail = text.slice(at);
  // A finished fence is the last thing: nothing in it is half written.
  if (/(^|\n) {0,3}(```|~~~)/.test(tail)) return text;

  // Only the last stretch can be half written, and searching all of a very long
  // line for it would be slow.
  const far = Math.max(0, tail.length - 2000);
  const before = tail.slice(0, far);
  tail = tail
    .slice(far)
    .replace(/!\[[^\]\n]*(?:\]\([^)\n]*)?$/, '')
    .replace(/\[([^\]\n]*)\]\([^)\n]*$/, '$1')
    .replace(/(^|[^\\\]])\[(?![ xX]\])([^\]\n]*)$/, '$1$2')
    .replace(/<\/?[a-z!][^<>\n]*$/i, '');
  tail = before + tail;

  const end = tail.trimEnd();
  let body = end;
  let close = '';
  const ticks = body.split('`').length - 1;
  if (ticks % 2) {
    if (body.endsWith('`')) body = body.slice(0, -1);
    else close = '`';
  }
  // Markers inside code are not markers.
  const prose = (): string => body.replace(/`[^`]*`/g, '').replace(close === '`' ? /`[^`]*$/ : /$^/, '');
  for (const mark of ['**', '__', '~~', '*']) {
    let rest = prose();
    if (mark === '*') rest = rest.replace(/\*\*/g, '').replace(/(^|\n)[ \t]*\* /g, '$1').replace(/(\s)\*(?=\s)/g, '$1');
    if ((rest.split(mark).length - 1) % 2 === 0) continue;
    if (body.endsWith(mark)) body = body.slice(0, -mark.length).trimEnd();
    else close += mark;
  }
  return `${head}${body}${close}`;
}

export interface Blocks {
  tokens: Token[];
  /** Changes when a reference link is defined, which can change earlier blocks. */
  links: string;
}

/**
 * Splits Markdown into blocks. While text is only being added, the blocks far
 * enough from the end are not read again.
 */
export function createBlockLexer(): (source: string) => Blocks {
  let done: Token[] = [];
  let prefix = '';
  return (source) => {
    // Footnotes are shown as written. Otherwise their definitions would vanish.
    const text = source.replace(/\r\n?/g, '\n').replace(/^\[\^([^\]\n]+)\]:/gm, '\\[^$1\\]:');
    const referenced = /^ {0,3}\[[^\]\n]+\]:/m.test(text);
    if (referenced || !text.startsWith(prefix)) {
      done = [];
      prefix = '';
    }
    let fresh: TokensList;
    try {
      fresh = Lexer.lex(text.slice(prefix.length), { gfm: true });
    } catch {
      // Thousands of nested marks run the reader out of room. Show them as
      // typed: a hostile reply must not take the page down.
      done = [];
      prefix = '';
      return { tokens: [{ type: 'unreadable', raw: text }], links: '' };
    }
    const tokens = [...done, ...fresh];
    if (!referenced) {
      // The last two blocks can still change: a list takes another item, a
      // paragraph turns out to be a heading.
      let keep = fresh.length;
      for (let solid = 0; keep > 0 && solid < 2; keep -= 1) if (fresh[keep - 1]?.type !== 'space') solid += 1;
      const settled = fresh.slice(0, keep);
      done = [...done, ...settled];
      prefix += settled.map((token) => token.raw).join('');
      // Should a block not be a slice of the source, everything is read again next time.
      if (!text.startsWith(prefix)) {
        done = [];
        prefix = '';
      }
    }
    return { tokens, links: referenced ? JSON.stringify(fresh.links) : '' };
  };
}
