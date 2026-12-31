import share from '../home/share.jpg';
import { SITE } from './site.ts';

/** Title and description for a page, also for the card people see when they share it. */
export function pageMeta(title: string | undefined, description: string) {
  const full = title ? `${title}, Snitt` : 'Snitt, React components cut from one block';
  return [
    { title: full },
    { name: 'description', content: description },
    { property: 'og:title', content: full },
    { property: 'og:description', content: description },
    { property: 'og:type', content: 'website' },
    { property: 'og:image', content: `${SITE}${share}` },
    { name: 'twitter:card', content: 'summary_large_image' },
  ];
}
