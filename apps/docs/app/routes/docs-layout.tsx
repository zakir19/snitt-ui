import { Outlet, useLocation, useRouteLoaderData } from 'react-router';
import type { SiteData } from './site.tsx';
import { DocsNav } from '../ui/docs-nav.tsx';

/** The list of pages beside a page. On a phone, search and the index do its job. */
export default function DocsLayout() {
  const data = useRouteLoaderData<SiteData>('routes/site');
  // A page that is rendered ahead of time ends in a slash, the same page in the browser does not.
  const pathname = useLocation().pathname.replace(/\/$/, '');
  if (!data) return <Outlet />;
  return (
    <div className="mx-auto grid max-w-[96rem] px-3 sm:px-5 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
      <DocsNav data={data} pathname={pathname} className="max-lg:hidden" />
      <Outlet />
    </div>
  );
}
