/** Writes one component as Markdown, for llms.txt, for agents and for the npm package. */

const cell = (text) => String(text ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

const MODIFIERS = new Set(['shift', 'control', 'ctrl', 'mod', 'alt', 'meta']);

/**
 * `['Shift', 'Tab']` is one combination, `['Home', 'End']` are two keys that do
 * the same. The first one says which it is.
 */
export function readKeys(keys) {
  return keys.length > 1 && MODIFIERS.has(keys[0].toLowerCase()) ? [keys.join('+')] : keys;
}

/** `@snitt-ui/react/button` becomes the path the shadcn CLI copies it to. */
export function asCopied(code) {
  return code
    .replace(/@snitt-ui\/react\/(hooks|lib)\//g, '@/$1/')
    .replace(/@snitt-ui\/react\/theme/g, '@snitt-ui/react/theme')
    .replace(/@snitt-ui\/react\/(?!theme)/g, '@/components/ui/');
}

function propsTable({ name, description, props, bases }) {
  const lines = [`### ${name}`, ''];
  if (description) lines.push(description, '');
  if (props.length) {
    lines.push('| Prop | Type | Default | What it does |', '| --- | --- | --- | --- |');
    for (const prop of props.filter((item) => !['className', 'children'].includes(item.name))) {
      lines.push(
        `| \`${prop.name}\`${prop.required ? ' (required)' : ''} | \`${cell(prop.type)}\` | ${prop.default ? `\`${cell(prop.default)}\`` : ''} | ${cell(prop.description)} |`,
      );
    }
    lines.push('');
  }
  if (bases.length) lines.push(`Also takes the props of ${bases.map((base) => `\`${base}\``).join(' and ')}.`, '');
  return lines.join('\n');
}

export function componentMarkdown(component, { homepage }) {
  const { name, title, summary, aliases, anatomy, parts, examples, keyboard, accessibility, usage, related, peers, helpers, motion } = component;
  const list = (items) => items.map((item) => `- ${item}`).join('\n');
  const exported = [...parts.map((part) => part.name), ...helpers].join(', ');
  const sections = [
    `# ${title}`,
    summary,
    aliases.length ? `Also known as: ${aliases.join(', ')}.` : '',
    `## Install\n\n\`\`\`sh\n# copy the code into your project\nnpx shadcn@latest add @snitt-ui/${name}\n\n# or use the package\nnpm install @snitt-ui/react${peers.length ? ` ${peers.join(' ')}` : ''}\n\`\`\``,
    `## Import\n\n\`\`\`tsx\nimport { ${exported} } from '@snitt-ui/react/${name}';\n// copied with the CLI: '@/components/ui/${name}'\n\`\`\``,
    `## Anatomy\n\n\`\`\`tsx\n${anatomy}\n\`\`\``,
    usage?.use?.length ? `## Use it for\n\n${list(usage.use)}` : '',
    usage?.avoid?.length ? `## Use something else for\n\n${list(usage.avoid)}` : '',
    `## Examples\n\n${examples
      .map((example) => `### ${example.title}\n\n${example.description ? `${example.description}\n\n` : ''}\`\`\`tsx\n${example.code}\n\`\`\``)
      .join('\n\n')}`,
    motion ? `## Motion\n\n${motion}` : '',
    keyboard?.length
      ? `## Keyboard\n\n| Keys | What happens |\n| --- | --- |\n${keyboard.map(({ keys, does }) => `| ${readKeys(keys).join(' or ')} | ${cell(does)} |`).join('\n')}`
      : '',
    accessibility ? `## Accessibility\n\n${list(accessibility.handled)}${accessibility.yours?.length ? `\n\nLeft to you:\n\n${list(accessibility.yours)}` : ''}` : '',
    `## Props\n\nEvery part takes \`className\` and passes other props to its element.\n\n${parts.map(propsTable).join('\n')}`,
    related.length ? `## Related\n\n${list(related.map((item) => `[${item}](${homepage}/components/${item}.md)`))}` : '',
  ];
  return `${sections.filter(Boolean).join('\n\n').trim()}\n`;
}
