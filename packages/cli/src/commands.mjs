import { writeFileSync } from 'node:fs';
import { mergeThreeWay, normalise } from './merge.mjs';
import { findCopies, hasUseClient, localise, readProject, UserError } from './project.mjs';
import { filesOf } from './registry.mjs';

const eol = (text) => (text.includes('\r\n') ? '\r\n' : '\n');

/** Where each copied component stands compared with the registry. */
async function inspect(cwd, registry, names = []) {
  const project = readProject(cwd);
  const copies = findCopies(cwd).filter((copy) => !names.length || names.includes(copy.item));
  for (const name of names) {
    if (!copies.some((copy) => copy.item === name)) {
      throw new UserError(`"${name}" was not found. Only files that still have their "// snitt" line can be upgraded.`);
    }
  }
  return Promise.all(
    copies.map(async (copy) => {
      const [latest, original] = await Promise.all([registry.latest(copy.item), registry.at(copy.item, copy.version)]);
      const find = (item) => filesOf(item).find((file) => file.name === copy.name);
      const before = find(original);
      const after = find(latest);
      // Some versions of the shadcn CLI take this line out of projects without server components, others leave it.
      const keepsUseClient = !before || !hasUseClient(before.content) || hasUseClient(copy.content);
      const base = before && localise(before.content, project, keepsUseClient);
      return {
        ...copy,
        latest: after?.version,
        source: latest,
        base,
        theirs: after && localise(after.content, project, keepsUseClient),
        isEdited: base === undefined ? undefined : normalise(base) !== normalise(copy.content),
        // The same version can be rebuilt, so the content decides, not the number.
        isOutdated: after !== undefined && after.hash !== copy.hash,
        problem: !after ? 'no longer in the registry' : base === undefined ? `version ${copy.version} is gone from the registry` : undefined,
      };
    }),
  );
}

export async function status({ cwd, registry, print }) {
  const rows = await inspect(cwd, registry);
  if (!rows.length) {
    print('No Snitt components were copied into this project yet.');
    return 0;
  }
  const width = Math.max(...rows.map((row) => row.name.length));
  for (const row of rows) {
    const state = row.problem ?? (row.isOutdated ? `${row.version} → ${row.latest}` : 'up to date');
    print(`${row.name.padEnd(width)}  ${state}${row.isEdited ? ', edited by you' : ''}`);
  }
  const waiting = rows.filter((row) => row.isOutdated && !row.problem).length;
  print(waiting ? `\n${waiting} can be upgraded. Run: npx @snitt-ui/cli upgrade` : '\nEverything is up to date.');
  return 0;
}

export async function upgrade({ cwd, registry, print, names, dryRun }) {
  const rows = await inspect(cwd, registry, names);
  const todo = rows.filter((row) => row.isOutdated);
  if (!todo.length) {
    print('Everything is up to date.');
    return 0;
  }

  let conflicted = 0;
  const packages = new Set();
  const missing = new Set();
  const present = new Set(findCopies(cwd).map((copy) => copy.name));

  for (const row of todo) {
    if (row.problem) {
      print(`skipped   ${row.shown}: ${row.problem}`);
      continue;
    }
    let content = row.theirs;
    let conflicts = 0;
    if (row.isEdited) {
      ({ content, conflicts } = mergeThreeWay({
        ours: row.content,
        base: row.base,
        theirs: row.theirs,
        labels: ['yours', `snitt ${row.version}`, `snitt ${row.latest}`],
      }));
    }
    if (!dryRun) writeFileSync(row.path, `${normalise(content)}\n`.replaceAll('\n', eol(row.content)));
    conflicted += conflicts ? 1 : 0;
    const how = conflicts ? `${conflicts} ${conflicts === 1 ? 'conflict' : 'conflicts'} to resolve` : row.isEdited ? 'merged with your changes' : 'updated';
    print(`${conflicts ? 'conflict' : dryRun ? 'would do' : 'done    '}  ${row.shown}: ${row.version} → ${row.latest}, ${how}`);

    for (const dependency of row.source.dependencies ?? []) packages.add(dependency);
    for (const dependency of row.source.registryDependencies ?? []) {
      const name = dependency.replace(/^@snitt-ui\//, '');
      if (!present.has(name) && name !== 'core') missing.add(dependency);
    }
    // A component can be split into more files later on.
    if (filesOf(row.source).some((file) => !present.has(file.name))) missing.add(`@snitt-ui/${row.item}`);
  }

  if (missing.size) print(`\nNow also needed: npx shadcn@latest add ${[...missing].join(' ')}`);
  // The styles live in a package with the same version as the components.
  const core = await registry.latest('core');
  for (const dependency of core?.dependencies ?? []) packages.add(dependency);
  if (packages.size) print(`\nInstall or update the packages they use:\n  ${[...packages].sort().join(' ')}`);
  if (conflicted) print(`\nOpen the ${conflicted === 1 ? 'file' : 'files'} with conflicts and look for <<<<<<<. Your version is on top.`);
  return conflicted ? 1 : 0;
}
