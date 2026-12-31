/**
 * Turns a stylesheet into the nested object the shadcn registry format uses:
 * `{ "@utility sn-press": { "transition": "…", "&:active": { "scale": "0.97" } } }`.
 */
export function cssToObject(source) {
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '');
  let index = 0;

  function readBlock() {
    const block = {};
    let text = '';
    let parens = 0;
    let quote = '';
    while (index < css.length) {
      const character = css[index];
      index += 1;
      if (quote) {
        text += character;
        if (character === quote) quote = '';
      } else if (character === '"' || character === "'") {
        quote = character;
        text += character;
      } else if (character === '(' || character === ')') {
        parens += character === '(' ? 1 : -1;
        text += character;
      } else if (parens === 0 && character === '{') {
        const name = clean(text);
        text = '';
        const inner = readBlock();
        block[name] = name in block ? { ...block[name], ...inner } : inner;
      } else if (parens === 0 && (character === ';' || character === '}')) {
        const declaration = clean(text);
        text = '';
        if (declaration.startsWith('@')) block[declaration] = {};
        else if (declaration) {
          const colon = declaration.indexOf(':');
          block[declaration.slice(0, colon).trim()] = declaration.slice(colon + 1).trim();
        }
        if (character === '}') return block;
      } else text += character;
    }
    return block;
  }

  return readBlock();
}

const clean = (text) => text.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim();
