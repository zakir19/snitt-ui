import { TableOfContents } from '@snitt-ui/react/table-of-contents';

const headings = [
  { id: 'care-washing', title: 'Washing' },
  { id: 'care-shells', title: 'Shell jackets and other clothes with a waterproof membrane', level: 3 },
  { id: 'care-wool', title: 'Wool', level: 3 },
  { id: 'care-drying', title: 'Drying' },
  { id: 'care-storing', title: 'Storing' },
  { id: 'care-down', title: 'Down', level: 3 },
];

export default function TableOfContentsNested() {
  return (
    <div className="grid gap-4 sm:grid-cols-[13rem_1fr]">
      <TableOfContents headings={headings} title="Care guide" />
      <article aria-label="Care guide text" tabIndex={0} className="h-72 overflow-y-auto rounded-xl bg-card px-5 text-sm leading-6 text-card-foreground">
        {headings.map(({ id, title, level }) => {
          const Heading = level === 3 ? 'h4' : 'h3';
          return (
            <section key={id} className="pt-4 pb-10">
              <Heading id={id} className="text-base font-semibold">
                {title}
              </Heading>
              <p className="pt-2">Close zips, turn it inside out and use a mild detergent.</p>
            </section>
          );
        })}
      </article>
    </div>
  );
}
