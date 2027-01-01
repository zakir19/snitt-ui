import './fonts/fonts.css';
import type { ReactNode } from 'react';
import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation } from 'react-router';
import type { Route } from './+types/root.ts';
import { DIALS_SCRIPT } from './lib/dials-script.ts';
import { SITE } from './lib/site.ts';
import { Message } from './ui/message.tsx';

export const links: Route.LinksFunction = () => [{ rel: 'icon', href: '/icon.svg', type: 'image/svg+xml' }];

export function Layout({ children }: { children: ReactNode }) {
  // Hosts serve a page with and without a slash at the end. Search engines are told about one of them.
  const { pathname } = useLocation();
  const address = `${SITE}${pathname.replace(/(.)\/$/, '$1')}`;
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <Meta />
        <Links />
        <link rel="canonical" href={address} />
        <meta property="og:url" content={address} />
        {/* Before the first paint: the theme someone is trying out, and a sign that scripts run at all. */}
        <script dangerouslySetInnerHTML={{ __html: `document.documentElement.dataset.script='';${DIALS_SCRIPT}` }} />
      </head>
      <body className="font-sans antialiased">
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

/** Every page brings its own frame: `routes/site.tsx`, `routes/bare.tsx`, or none, like the home page, which so has to load none of it. */
export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const missing = isRouteErrorResponse(error) && error.status === 404;
  return (
    <main id="content" className="mx-auto max-w-3xl px-5 py-24">
      {missing ? (
        <Message title="This page does not exist">The address may have changed. Look for it in the list of components.</Message>
      ) : (
        <Message title="This page could not be shown">Reload it to try again.</Message>
      )}
      {import.meta.env.DEV && error instanceof Error ? <pre className="mt-6 overflow-auto text-xs">{error.stack}</pre> : null}
    </main>
  );
}
