import type { PartData } from '../lib/data.server.ts';
import { Inline } from './inline.tsx';

const HIDDEN = new Set(['className', 'children']);

/** The props of one part. A table on a wide screen, a list on a narrow one. */
export function PropsTable({ part }: { part: PartData }) {
  const props = part.props.filter(({ name }) => !HIDDEN.has(name));
  const base = part.bases.join(' and ');
  return (
    <section aria-labelledby={`part-${part.name}`} className="grid gap-3">
      <h3 id={`part-${part.name}`} className="scroll-mt-24 font-mono text-base font-semibold">
        {part.name}
      </h3>
      {part.description ? <p className="max-w-prose text-pretty text-muted-foreground"><Inline>{part.description}</Inline></p> : null}
      {props.length ? (
        <dl className="grid sn-cut-y">
          {props.map((prop) => (
            <div key={prop.name} className="grid gap-x-6 gap-y-2 rounded-2xl bg-card p-4 text-sm md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              <dt className="grid content-start justify-items-start gap-1.5">
                <span className="flex flex-wrap items-baseline gap-x-2 font-mono font-semibold">
                  {prop.name}
                  {prop.required ? <span className="font-sans text-xs font-medium text-destructive-ink">required</span> : null}
                </span>
                <code className="font-mono text-xs [overflow-wrap:anywhere] text-muted-foreground">{prop.type}</code>
              </dt>
              <dd className="grid content-start gap-1 text-pretty">
                {prop.description ? (
                  <p>
                    <Inline>{prop.description}</Inline>
                  </p>
                ) : null}
                {prop.default ? (
                  <span className="text-muted-foreground">
                    Default: <code className="font-mono text-xs">{prop.default}</code>
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {base ? (
        <p className="text-sm text-muted-foreground">
          {props.length ? 'Also takes' : 'Takes'} the props of <code className="font-mono text-xs">{base}</code>.
        </p>
      ) : null}
    </section>
  );
}
