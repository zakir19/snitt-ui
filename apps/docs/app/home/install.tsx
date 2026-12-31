import { SquareTerminalIcon } from 'lucide-react';
import { ADD_REGISTRY } from '../lib/site.ts';

/** What the command line really answers, for a project with two copied components in it. */
const SESSION: { command?: string; says?: string }[] = [
  { command: ADD_REGISTRY },
  { command: 'npx shadcn@latest add @snitt-ui/theme @snitt-ui/button @snitt-ui/dialog' },
  { command: 'npx @snitt-ui/cli status' },
  { says: 'button  up to date, edited by you\ndialog  up to date\n\nEverything is up to date.' },
];

const WAYS = [
  { title: 'With Tailwind CSS 4', text: 'One line in your stylesheet, after Tailwind itself. It brings the theme and tells Tailwind where to look.', line: "@import '@snitt-ui/react/snitt.css';" },
  { title: 'Without Tailwind', text: 'Import the ready-made stylesheet once. Your own CSS wins over it, because ours sits in cascade layers.', line: "import '@snitt-ui/react/styles.css';" },
  { title: 'One at a time', text: 'Every component has its own entry, so a page only carries what it uses.', line: "import { Button } from '@snitt-ui/react/button';" },
];

/** How it gets into a project. */
export function Install() {
  return (
    <section className="hm-install" data-tone="light" aria-labelledby="install">
      <i className="hm-install-dark" data-tone="dark" />
      <div className="hm-wide">
        <div className="hm-install-main">
          <div className="hm-words">
            <h2 id="install">Take it from your terminal</h2>
            <p>Copy the components you need with the shadcn command, or install all of them as a package. Our own command tells you what has changed since.</p>
          </div>
          <div className="hm-terminal">
            <p className="hm-terminal-bar">
              <span className="hm-lights" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="hm-terminal-tab">
                <SquareTerminalIcon aria-hidden="true" className="size-3.5" />
                nordlund-shop
              </span>
            </p>
            <div className="hm-terminal-panes">
              <pre>
                <code>
                  {SESSION.map(({ command, says }) => (
                    <span key={command ?? says} data-says={says ? '' : undefined}>
                      {command ? `$ ${command}` : says}
                    </span>
                  ))}
                </code>
              </pre>
              <pre>
                <code>
                  <b>import</b> {'{ Button }'} <b>from</b> <q>&apos;@/components/ui/button&apos;</q>;{'\n\n'}
                  <b>export function</b> <u>SaveOrder</u>() {'{\n  '}
                  <b>return</b> {'('}
                  {'\n    <'}
                  <u>Button</u>
                  {'>\n      Save order\n    </'}
                  <u>Button</u>
                  {'>\n  );\n}'}
                </code>
              </pre>
            </div>
          </div>
        </div>
        <ul className="hm-ways">
          {WAYS.map(({ title, text, line }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
              <code>{line}</code>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
