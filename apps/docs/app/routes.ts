import { index, layout, route, type RouteConfig } from '@react-router/dev/routes';

export default [
  // It has a frame of its own, and loads nothing of the documentation's.
  index('routes/home.tsx'),
  layout('routes/bare.tsx', [
    route('preview/:name', 'routes/preview.tsx'),
    // Only somebody who follows a wrong link inside the site gets here. Hosts serve /404, which has the frame.
    route('*', 'routes/not-found.tsx'),
  ]),
  layout('routes/site.tsx', [
    route('themes', 'routes/themes.tsx'),
    route('motion', 'routes/motion.tsx'),
    route('blocks', 'routes/blocks.tsx'),
    route('blocks/:name', 'routes/block.tsx'),
    route('pieces', 'routes/pieces.tsx'),
    route('pieces/:category', 'routes/piece-category.tsx'),
    route('pieces/:category/:name', 'routes/piece.tsx'),
    layout('routes/docs-layout.tsx', [
      route('components', 'routes/components.tsx'),
      route('components/:name', 'routes/component.tsx'),
      route('docs/:name', 'routes/guide.tsx'),
    ]),
    route('404', 'routes/not-found.tsx', { id: 'missing' }),
  ]),
] satisfies RouteConfig;
