/**
 * Highlights code at build time. Shiki finds out what each piece is, and we only
 * keep that: `{ text: 'const', kind: 'keyword' }`. The colours are up to
 * CodeBlock, so they follow the theme and always have enough contrast.
 */
import { createHighlighter } from 'shiki';

/** From general to specific: later rules win when both match. */
const SCOPES = {
  string: ['string', 'punctuation.definition.string', 'markup.inline.raw', 'constant.other.symbol'],
  number: ['constant.numeric', 'keyword.other.unit'],
  constant: ['constant.language', 'constant.character.escape', 'support.constant'],
  keyword: ['keyword', 'storage', 'storage.type', 'keyword.operator.expression', 'keyword.operator.new', 'entity.name.tag.css', 'punctuation.definition.keyword'],
  punctuation: ['punctuation', 'meta.brace', 'keyword.operator', 'punctuation.section.embedded'],
  function: ['entity.name.function', 'support.function', 'meta.function-call entity.name.function'],
  type: ['entity.name.type', 'support.type.primitive', 'support.class', 'entity.other.inherited-class'],
  tag: ['entity.name.tag', 'support.class.component'],
  attribute: ['entity.other.attribute-name', 'support.type.property-name', 'variable.css', 'meta.object-literal.key', 'support.type.property-name.json'],
  comment: ['comment', 'punctuation.definition.comment'],
};

const KINDS = Object.keys(SCOPES);
const colourOf = (index) => `#0000${(index + 1).toString(16).padStart(2, '0')}`;
const kindOf = new Map(KINDS.map((kind, index) => [colourOf(index), kind]));

const theme = {
  name: 'snitt-kinds',
  type: 'light',
  fg: '#000000',
  bg: '#ffffff',
  settings: KINDS.map((kind, index) => ({ scope: SCOPES[kind], settings: { foreground: colourOf(index) } })),
};

const LANGUAGES = ['tsx', 'ts', 'css', 'json', 'sh', 'md', 'html'];
const NAMES = { typescript: 'ts', javascript: 'ts', js: 'ts', jsx: 'tsx', bash: 'sh', shell: 'sh', markdown: 'md' };

let ready;
const cache = new Map();

/** @returns {Promise<{ text: string, kind?: string }[][]>} one list of tokens for each line */
export async function highlight(code, language = 'tsx') {
  const lang = NAMES[language] ?? language;
  const key = `${lang}\n${code}`;
  if (!cache.has(key)) {
    ready ??= createHighlighter({ themes: [theme], langs: LANGUAGES });
    const highlighter = await ready;
    const known = LANGUAGES.includes(lang);
    const { tokens } = highlighter.codeToTokens(code.trimEnd(), { lang: known ? lang : 'text', theme: 'snitt-kinds' });
    cache.set(key, tokens.map(joinLine));
  }
  return cache.get(key);
}

/** Neighbours of the same kind become one, which keeps pages small. */
function joinLine(line) {
  const joined = [];
  for (const { content, color } of line) {
    const kind = kindOf.get(color?.toLowerCase());
    const last = joined.at(-1);
    // White space looks the same in any colour.
    if (last && (last.kind === kind || !content.trim())) last.text += content;
    else joined.push(kind ? { text: content, kind } : { text: content });
  }
  return joined;
}
