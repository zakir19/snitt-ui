/** The colour names a terminal can ask for. The component maps them to tokens. */
export type AnsiColor = 'black' | 'red' | 'green' | 'yellow' | 'blue' | 'magenta' | 'cyan' | 'white';

export interface AnsiStyle {
  color?: AnsiColor;
  background?: AnsiColor;
  bold?: boolean;
  dim?: boolean;
  italic?: boolean;
  underline?: boolean;
  inverse?: boolean;
}

export interface AnsiSegment extends AnsiStyle {
  text: string;
}

const COLORS: AnsiColor[] = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];

/**
 * Escape sequences (also ones cut off at the end of a stream), then single
 * control characters, then plain text. Only colour and weight are ever read;
 * cursor movement, window titles, links and the rest are thrown away.
 */
const TOKEN =
  // eslint-disable-next-line no-control-regex
  /\x1b\[([0-?]*)[ -/]*([@-~])|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\|$)|\x1b\[[0-?]*[ -/]*$|\x1b.?|\r\n|[\x00-\x08\x0a-\x1f\x7f-\x9f]|[^\x00-\x08\x0a-\x1f\x7f-\x9f]+/g;

function apply(style: AnsiStyle, parameters: string): AnsiStyle {
  const codes = parameters.split(/[;:]/).map(Number);
  let next: AnsiStyle = { ...style };
  for (let index = 0; index < codes.length; index += 1) {
    const code = codes[index] ?? 0;
    if (code === 0) next = {};
    else if (code === 1) next.bold = true;
    else if (code === 2) next.dim = true;
    else if (code === 3) next.italic = true;
    else if (code === 4) next.underline = true;
    else if (code === 7) next.inverse = true;
    else if (code === 22) {
      delete next.bold;
      delete next.dim;
    } else if (code === 23) delete next.italic;
    else if (code === 24) delete next.underline;
    else if (code === 27) delete next.inverse;
    else if (code === 39) delete next.color;
    else if (code === 49) delete next.background;
    else if ((code >= 30 && code <= 37) || (code >= 90 && code <= 97)) next.color = COLORS[code % 10];
    else if ((code >= 40 && code <= 47) || (code >= 100 && code <= 107)) next.background = COLORS[code % 10];
    // 256 and true colour carry their own numbers, which are skipped.
    else if (code === 38 || code === 48) index += codes[index + 1] === 5 ? 2 : codes[index + 1] === 2 ? 4 : 0;
  }
  return next;
}

/** Turns terminal output into lines of styled text. Never produces markup. */
export function parseAnsi(input: string): AnsiSegment[][] {
  let style: AnsiStyle = {};
  let line: AnsiSegment[] = [];
  const lines: AnsiSegment[][] = [line];
  // A carriage return means the next text writes over the line, as progress bars do.
  let returned = false;
  for (const match of input.matchAll(TOKEN)) {
    const [token, parameters, final] = match;
    if (token === '\n' || token === '\r\n') {
      line = [];
      lines.push(line);
      returned = false;
    } else if (token === '\r') returned = true;
    else if (token === '\b') {
      const last = line.at(-1);
      if (last) {
        last.text = last.text.slice(0, -1);
        if (!last.text) line.pop();
      }
    } else if (token.startsWith('\x1b')) {
      if (final === 'm') style = apply(style, parameters ?? '');
    } else if (token >= ' ' && !(token.length === 1 && token >= '\x7f' && token <= '\x9f')) {
      if (returned) line.length = 0;
      returned = false;
      line.push({ ...style, text: token });
    } else if (token === '\t') line.push({ ...style, text: token });
  }
  if (lines.length > 1 && lines.at(-1)?.length === 0) lines.pop();
  return lines;
}

/** Keeps the last lines, without reading the ones that will be dropped. */
export function tail(output: string, limit: number): { text: string; dropped: number } {
  let start = output.endsWith('\n') ? output.length - 1 : output.length;
  for (let count = 0; count < limit && start >= 0; count += 1) start = output.lastIndexOf('\n', start - 1);
  if (start < 0) return { text: output, dropped: 0 };
  let dropped = 0;
  for (let at = output.indexOf('\n'); at !== -1 && at <= start; at = output.indexOf('\n', at + 1)) dropped += 1;
  return { text: output.slice(start + 1), dropped };
}
