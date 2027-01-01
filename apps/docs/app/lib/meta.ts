import share from '../home/share.jpg';
import { SITE } from './site.ts';

export interface Page {
  title: string;
  description: string;
  /** The pages above this one, and this one last. */
  trail: [title: string, path: string][];
}

/** Title and description for a page, for search engines and for the card people see when they share it. */
export function pageMeta({ title, description, trail }: Page) {
  const full = `${title}, Snitt`;
  return [
    { title: full },
    { name: 'description', content: description },
    { property: 'og:title', content: full },
    { property: 'og:description', content: description },
    { property: 'og:type', content: 'website' },
    { property: 'og:site_name', content: 'Snitt' },
    { property: 'og:image', content: `${SITE}${share}` },
    { name: 'twitter:card', content: 'summary_large_image' },
    {
      'script:ld+json': {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [['Snitt', '/'], ...trail].map(([name, path], index) => ({ '@type': 'ListItem', position: index + 1, name, item: `${SITE}${path}` })),
      },
    },
  ];
}

/** For an address without a page. */
export const missingMeta = () => [{ title: 'Page not found, Snitt' }, { name: 'robots', content: 'noindex' }];
