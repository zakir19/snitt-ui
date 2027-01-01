import { MAKER, SITE, SOURCE } from './site.ts';

/** What the whole site is, once, on the home page. The names help a search engine to tell it from the Nordic word for a cut. */
export function siteFacts({ description, version }: { description: string; version: string }) {
  return {
    'script:ld+json': {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'WebSite', '@id': `${SITE}/#website`, url: `${SITE}/`, name: 'Snitt', alternateName: ['Snitt UI', 'snitt-ui'], description, inLanguage: 'en' },
        {
          '@type': 'SoftwareSourceCode',
          '@id': `${SITE}/#library`,
          name: 'Snitt',
          description,
          url: `${SITE}/`,
          version,
          programmingLanguage: 'TypeScript',
          runtimePlatform: 'React 19',
          license: 'https://opensource.org/license/mit',
          ...(SOURCE ? { codeRepository: SOURCE } : {}),
          author: { '@type': 'Person', name: MAKER },
        },
      ],
    },
  };
}
