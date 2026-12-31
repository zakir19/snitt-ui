import { CheckIcon, CircleDashedIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Head } from './head.tsx';

type Answer = 'yes' | 'open' | string;

/** What runs on every one of them before a release, and what nobody has done yet. See docs/guides/accessibility.md and the pieces workbench. */
const ROWS: { what: string; components: Answer; pieces: Answer }[] = [
  { what: 'No accessibility problems found by axe, light and dark', components: 'yes', pieces: 'yes' },
  { what: 'Fits a screen 320 pixels wide, in both directions', components: 'yes', pieces: 'yes' },
  { what: 'The server sends what the browser would draw', components: 'yes', pieces: 'yes' },
  { what: 'Works from the keyboard', components: 'Every key it documents', pieces: 'Tab reaches it' },
  { what: 'Colours clear their contrast', components: 'For 1,260 brand colours', pieces: 'yes' },
  { what: 'Holds still for people who ask for less motion', components: 'Built in', pieces: 'yes' },
  { what: 'Safari and Firefox', components: 'open', pieces: 'open' },
  { what: 'Real screen readers', components: 'open', pieces: 'open' },
  { what: 'Real phones', components: 'open', pieces: 'open' },
];

function Cell({ answer }: { answer: Answer }) {
  if (answer === 'yes')
    return (
      <td data-answer="yes">
        <CheckIcon aria-label="Checked" />
      </td>
    );
  if (answer === 'open')
    return (
      <td data-answer="open">
        <CircleDashedIcon aria-hidden="true" />
        Not yet
      </td>
    );
  return <td>{answer}</td>;
}

/** Version 0.1, said plainly. */
export function Checked({ version }: { version: string }) {
  return (
    <section id="checked" className="hm-section" data-tone="light" aria-labelledby="checked-title">
      <div className="hm-wide">
        <Head id="checked-title" title={<>What we checked, and what we haven’t</>}>
          This is version {version}. What has a tick runs on every one of them before it is released. The last three rows are what we still owe you.{' '}
          <Link to="/docs/accessibility">Read all of it</Link>.
        </Head>
        <table className="hm-table">
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Check</span>
              </th>
              <th scope="col">Components</th>
              <th scope="col">Pieces</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(({ what, components, pieces }) => (
              <tr key={what}>
                <th scope="row">{what}</th>
                <Cell answer={components} />
                <Cell answer={pieces} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
