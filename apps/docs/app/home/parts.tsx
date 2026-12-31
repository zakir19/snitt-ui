import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@snitt-ui/react/lib/utils';
import { Head } from './head.tsx';
import { Later } from './later.tsx';
import { Pattern, Plates } from './offcut.tsx';
import type { HomeProps } from './page.tsx';

// The server draws them, and the browser fetches each when somebody gets near.
const [Agent, Chart, Dates, Form, Grid] = import.meta.env.SSR
  ? await Promise.all([
      import('./demo-agent.tsx').then((module) => module.AgentDemo),
      import('./demo-chart.tsx').then((module) => module.ChartDemo),
      import('./demo-dates.tsx').then((module) => module.DatesDemo),
      import('./demo-form.tsx').then((module) => module.FormDemo),
      import('./demo-grid.tsx').then((module) => module.GridDemo),
    ])
  : [];
const load = {
  agent: async () => (await import('./demo-agent.tsx')).AgentDemo,
  chart: async () => (await import('./demo-chart.tsx')).ChartDemo,
  dates: async () => (await import('./demo-dates.tsx')).DatesDemo,
  form: async () => (await import('./demo-form.tsx')).FormDemo,
  grid: async () => (await import('./demo-grid.tsx')).GridDemo,
};

function Tile({ to, title, className, children, demo }: { to: string; title: ReactNode; className: string; children: ReactNode; demo: ReactNode }) {
  return (
    <article className={cn('hm-tile', className)}>
      <div className="hm-tile-words">
        <h3>
          <Link to={to} prefetch="intent">
            {title}
          </Link>
        </h3>
        <p>{children}</p>
      </div>
      <div className="hm-tile-demo light">{demo}</div>
    </article>
  );
}

/** The parts that are hard to build, working. */
export function Parts({ components, groups }: Pick<HomeProps, 'components' | 'groups'>) {
  return (
    <section className="hm-section" data-tone="light" aria-labelledby="parts">
      <div className="hm-wide">
        <Head id="parts" title={<>Every part you’d expect, and the ones that take a week</>}>
          Buttons are easy. These come with the same names, the same colours and the same feel.
        </Head>
        <div className="hm-tiles">
          <div className="hm-tiles-main">
            <Tile to="/components/data-grid" title="A data grid with ten thousand rows" className="hm-tile-grid" demo={<Later drawn={Grid} load={load.grid} give={{}} />}>
              Sort, filter, resize and edit, from the keyboard as well. Only the rows near the view are on the page.
            </Tile>
            <Tile to="/components/calendar" title="Dates that stay put" className="hm-tile-dates" demo={<Later drawn={Dates} load={load.dates} give={{}} />}>
              A day is written as 2026-06-16, so it never slips to the day before in another time zone.
            </Tile>
            <Tile to="/components/form" title="Forms that say what’s wrong" className="hm-tile-form" demo={<Later drawn={Form} load={load.form} give={{}} />}>
              Errors sit by their field, are read out, and tell you how to fix it.
            </Tile>
          </div>
          <div className="hm-tiles-side">
            <Tile to="/components/tool-call" title="An agent in your product" className="hm-tile-agent" demo={<Later drawn={Agent} load={load.agent} give={{}} />}>
              Messages, tool calls, plans, and a question before anything is sent.
            </Tile>
            <Tile to="/components/chart" title={<>Charts people can tell apart</>} className="hm-tile-chart dark" demo={<Later drawn={Chart} load={load.chart} give={{}} />}>
              Eight colours in an order that holds up with colour blindness, and a table for screen readers.
            </Tile>
          </div>
          <div className="hm-tiles-foot">
            <Tile to="/themes" title="One block, and a cut" className="hm-tile-cut" demo={<Plates />}>
              Parts of one control are one block with a thin gap through it. What you choose comes loose, so you see it without colour too. Set the gap to 0 and it
              looks like any other library.
            </Tile>
            <Tile to="/components" title={`And ${components - 5} more`} className="hm-tile-more" demo={<Pattern />}>
              From a badge to a filter builder. Point at one of these, or read the whole list below.
            </Tile>
          </div>
        </div>
        <div className="hm-index">
          <h3>All {components}</h3>
          <dl>
            {groups.map(({ title, items }) => (
              <div key={title}>
                <dt>
                  {title} <span>{items.length}</span>
                </dt>
                <dd>
                  {items.map((item, index) => (
                    <span key={item.name}>
                      <Link to={`/components/${item.name}`}>{item.title}</Link>
                      {index < items.length - 1 ? ', ' : ''}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
