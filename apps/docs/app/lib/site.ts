/**
 * Where the site lives. Sharing, the registry and the notes for agents need a whole
 * address. `tools/set-address.mjs` changes it everywhere at once, and
 * `tools/check-site.mjs --release` refuses a build that still has the placeholder.
 */
export const SITE = 'https://snitt-ui.vercel.app';

/** Where the source is. Links to it are left out until there is one. Set by the same tool. */
export const SOURCE: string | undefined = 'https://github.com/zakir19/snitt-ui';

/** Who makes this, and the public page where people can thank them. Links to it are left out until there is one. */
export const MAKER = 'Zakir';
export const COFFEE: string | undefined = 'https://buymeacoffee.com/ZakirHusain';

/** Shows Google Search Console that the site is ours. Everybody can read it, and it has to stay. Another address needs another one. */
export const GOOGLE_PROOF = 'kfF1NZgcOB8lNtIAaspPrSP9qESphwJZr_9Q-xbZ1n8';

/** Tells the shadcn CLI, once per project, where our code lives. Quoted, because Windows PowerShell takes unquoted braces for itself. */
export const ADD_REGISTRY = `npx shadcn@latest registry add "@snitt-ui=${SITE}/r/{name}.json"`;
