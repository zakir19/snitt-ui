/** Notes to our own linters mean nothing in someone else's project, so they are left out of what people copy. */
export function tidy(code) {
  const note = '(?:lint-ok|oxlint-disable)';
  return code
    .replace(new RegExp(`^[ \\t]*(?:\\/\\/ ${note}[^\\n]*|\\{?\\/\\* ${note}(?:(?!\\*\\/)[^])*\\*\\/\\}?)\\n`, 'gm'), '')
    .replace(new RegExp(`[ \\t]*\\{\\/\\* ${note}(?:(?!\\*\\/)[^])*\\*\\/\\}`, 'g'), '')
    .replace(new RegExp(`[ \\t]*\\/\\* ${note}(?:(?!\\*\\/)[^])*\\*\\/`, 'g'), '')
    .replace(new RegExp(`[ \\t]*\\/\\/ ${note}[^\\n]*$`, 'gm'), '');
}
