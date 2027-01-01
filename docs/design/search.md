# Being found

How pages are named for search engines, and which searches we want to win.

## Where the words are

| What | Where |
| --- | --- |
| Titles and descriptions of components, blocks, pieces and guides | `apps/docs/app/lib/pages.server.ts` |
| What people type when it is not our own name for a thing | `apps/docs/app/lib/search-names.ts` |
| Facts about the whole site, such as its name, source and licence | `apps/docs/app/lib/site-facts.ts` |
| Sitemap and robots.txt | `apps/docs/react-router.config.ts` |
| The check | `tools/check-site.mjs`. A build for release stops when it fails |

## Rules

- **Our names stay on the page, their words go in the title.** The page says “Dialog”, its title says “React modal dialog component”. A new component gets a title by itself. Add a line to `search-names.ts` only when people call it something else.
- **Every page has a title and a description of its own.** A title has room for 62 characters, a description for 70 to 165.
- **Nothing is claimed that is not on the page.** No stars, ratings or numbers of users in the structured data.
- **A preview, the 404 page and the Markdown copies are hidden** from search engines. Agents can still read them.
- **Every block and component is linked from several pages.** “In a whole screen” on a component page does that for blocks.

## Which searches

A new site does not win “React component library” or “React button” against names with years of links. Go for what few others have, and grow from there.

| First | Later | Needs links from other sites |
| --- | --- | --- |
| Snitt UI | React kanban board, event calendar, filter builder | React component library |
| React components for AI agents: approval, tool call, dry run, undo | React signature pad, phone input, tour | React data grid, date picker |
| The names of pieces, and “animated React” with a kind | React templates for dashboards and checkouts | Animated React components |

Look at Search Console once a week. Pages in places 8 to 20 come first: make the page answer the search better, and link to it from related pages.
