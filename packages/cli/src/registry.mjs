import { readStamp, UserError } from './project.mjs';

export const DEFAULT_REGISTRY = 'https://snitt-ui.vercel.app/r';

/** Reads items from the registry. Each one is fetched once. */
export function createRegistry(base) {
  const root = base.replace(/\/$/, '');
  const known = new Map();

  async function load(path) {
    let response;
    try {
      response = await fetch(`${root}/${path}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(20_000) });
    } catch (error) {
      throw new UserError(`Could not reach ${root}: ${error.cause?.message ?? error.message}`);
    }
    if (response.status === 404) return undefined;
    if (!response.ok) throw new UserError(`${root}/${path} answered ${response.status}.`);
    return response.json();
  }

  const get = (path) => {
    if (!known.has(path)) known.set(path, load(path));
    return known.get(path);
  };
  return {
    latest: (name) => get(`${name}.json`),
    at: (name, version) => get(`${version}/${name}.json`),
  };
}

/** The files of an item, each with the name and hash from its first line. */
export const filesOf = (item) =>
  (item?.files ?? []).flatMap(({ content }) => {
    const stamp = content && readStamp(content);
    return stamp ? [{ ...stamp, content }] : [];
  });
