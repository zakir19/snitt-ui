/**
 * Reads a component's public API from its source: exported parts, their own
 * props with types, defaults and docs, and what they pass through to.
 *
 * It works on text and syntax only. That keeps it fast and means the docs show
 * the types as they were written, not as a compiler expanded them.
 */
import { parseSync } from 'oxc-parser';

const collapse = (text) => text.replace(/\s+/g, ' ').trim();

function parseDoc(raw) {
  const lines = raw
    .replace(/^\*+/, '')
    .split('\n')
    .map((line) => line.replace(/^\s*\*? ?/, '').trimEnd());
  const text = [];
  const tags = {};
  let current;
  for (const line of lines) {
    const tag = /^@(\w+)\s*(.*)$/.exec(line.trim());
    if (tag) {
      current = tag[1];
      tags[current] = tag[2];
    } else if (current) tags[current] += ` ${line.trim()}`;
    else text.push(line);
  }
  for (const name of Object.keys(tags)) tags[name] = tags[name].trim();
  return { description: collapse(text.join('\n')), tags };
}

/** What a heritage clause like `Omit<ComponentProps<'a'>, 'className'>` lets through. */
function describeBase(text) {
  const element = /ComponentProps(?:WithRef|WithoutRef)?<\s*'(\w+)'\s*>/.exec(text) ?? /ComponentProps<\s*'(\w+)'/.exec(text);
  if (element) return `<${element[1]}>`;
  const primitive = /\b([A-Z]\w*Primitive(?:\.\w+)*|[A-Z]\w+(?:\.\w+)+)\.Props\b/.exec(text) ?? /\b([A-Z]\w*Primitive(?:\.\w+)*)\b/.exec(text);
  if (primitive) return primitive[1].replace('Primitive', '');
  return undefined;
}

export function readComponentApi(source, filename) {
  const { program, comments, errors } = parseSync(filename, source, { lang: 'tsx' });
  if (errors.length) throw new Error(`${filename}: ${errors[0].message}`);

  const slice = (node) => source.slice(node.start, node.end);
  const docBefore = (node) => {
    const comment = comments.findLast(
      ({ type, end, value }) =>
        type === 'Block' && value.startsWith('*') && end <= node.start && !source.slice(end, node.start).trim(),
    );
    return comment ? parseDoc(comment.value) : undefined;
  };

  const interfaces = new Map();
  const aliases = new Map();
  const functions = new Map();
  const exported = new Set();
  const imports = [];

  for (const statement of program.body) {
    if (statement.type === 'ImportDeclaration') imports.push(statement.source.value);
    const isExport = statement.type === 'ExportNamedDeclaration';
    const node = isExport && statement.declaration ? statement.declaration : statement;
    const doc = docBefore(statement);
    if (isExport && !statement.declaration) {
      for (const specifier of statement.specifiers) exported.add(specifier.local.name);
    }
    const name = node.id?.name;
    if (node.type === 'TSInterfaceDeclaration') interfaces.set(name, { node, doc });
    else if (node.type === 'TSTypeAliasDeclaration') aliases.set(name, { node, doc });
    else if (node.type === 'FunctionDeclaration') functions.set(name, { node, doc });
    if (isExport && name) exported.add(name);
    if (isExport && node.type === 'VariableDeclaration') {
      for (const declarator of node.declarations) exported.add(declarator.id.name);
    }
  }

  const expand = (text) => {
    const alias = aliases.get(text);
    return alias ? collapse(slice(alias.node.typeAnnotation)).replace(/^\| /, '') : text;
  };

  function readProps(name, visited = new Set()) {
    const entry = interfaces.get(name);
    if (!entry || visited.has(name)) return { props: [], bases: [] };
    visited.add(name);
    const bases = [];
    const props = [];
    for (const heritage of entry.node.extends ?? []) {
      const text = collapse(slice(heritage));
      const local = /^(\w+)$/.exec(text) ?? /^(?:Omit|Pick|Partial)<\s*(\w+)\s*,/.exec(text);
      if (local && interfaces.has(local[1])) {
        const inherited = readProps(local[1], visited);
        props.push(...inherited.props);
        bases.push(...inherited.bases);
      } else {
        const base = describeBase(text);
        if (base) bases.push(base);
      }
    }
    for (const member of entry.node.body.body) {
      if (member.type !== 'TSPropertySignature' && member.type !== 'TSMethodSignature') continue;
      const key = member.key.name ?? member.key.value;
      const type =
        member.type === 'TSMethodSignature'
          ? collapse(slice(member).replace(/^[^(<]*/, '').replace(/;$/, ''))
          : collapse(slice(member.typeAnnotation.typeAnnotation));
      const doc = docBefore(member);
      const index = props.findIndex((prop) => prop.name === key);
      if (index >= 0) props.splice(index, 1);
      props.push({
        name: key,
        type: expand(type),
        required: !member.optional,
        default: doc?.tags.default,
        description: doc?.description ?? '',
        deprecated: doc?.tags.deprecated,
      });
    }
    return { props, bases: [...new Set(bases)] };
  }

  const parts = {};
  for (const name of exported) {
    const fn = functions.get(name);
    if (!fn || !/^[A-Z]/.test(name)) continue;
    const annotation = fn.node.params[0]?.typeAnnotation?.typeAnnotation;
    const propsName = annotation ? slice(annotation).replace(/<.*/s, '') : undefined;
    const known = propsName && interfaces.has(propsName);
    parts[name] = {
      description: fn.doc?.description ?? '',
      propsType: propsName,
      ...(known
        ? readProps(propsName)
        : { props: [], bases: annotation ? [describeBase(slice(annotation))].filter(Boolean) : [] }),
    };
  }

  return { parts, exports: [...exported], imports };
}
