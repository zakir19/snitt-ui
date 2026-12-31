import '@fontsource-variable/jetbrains-mono';
import '../app.css';
import { ThemeProvider } from '@snitt-ui/react/theme-provider';
import { Toaster } from '@snitt-ui/react/toast';
import { TooltipProvider } from '@snitt-ui/react/tooltip';
import { SkipLink } from '@snitt-ui/react/visually-hidden';
import { Outlet } from 'react-router';
import type { Route } from './+types/site.ts';
import { getCatalog } from '../lib/data.server.ts';
import { useDials } from '../lib/theme-dials.ts';
import { SearchProvider } from '../ui/search.tsx';
import { SiteFooter } from '../ui/site-footer.tsx';
import { SiteHeader } from '../ui/site-header.tsx';

export async function loader() {
  const { version, categories, components, guides, blocks } = await getCatalog();
  return {
    version,
    blocks: blocks.map(({ name, title }) => ({ name, title })),
    guides,
    categories,
    // Everything search needs, and nothing it does not: this is on every page.
    components: components.map(({ name, title, category, aliases }) => ({ name, title, category, aliases })),
  };
}

export type SiteData = Awaited<ReturnType<typeof loader>>;

/** The frame of the documentation: header, search and footer. */
export default function Site({ loaderData }: Route.ComponentProps) {
  // Keeps the theme someone is trying out on every page.
  useDials();
  return (
    <ThemeProvider>
      <TooltipProvider>
        <SearchProvider data={loaderData}>
          <SkipLink href="#content" />
          <SiteHeader />
          <Outlet />
          <SiteFooter data={loaderData} />
        </SearchProvider>
        <Toaster />
      </TooltipProvider>
    </ThemeProvider>
  );
}
