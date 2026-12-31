import { Reveal, RevealGroup } from '@snitt-ui/react/reveal';

const numbers = [
  { figure: '10 years', text: 'we keep spare fabric' },
  { figure: '4 200', text: 'jackets mended' },
  { figure: '60 days', text: 'to send it back' },
  { figure: '1 workshop', text: 'two streets away' },
];

export default function RevealGroupExample() {
  return (
    <div tabIndex={0} role="region" aria-label="Nordlund in numbers" className="sn-focus h-64 w-full max-w-sm overflow-y-auto rounded-xl bg-muted p-3">
      <p className="flex h-60 items-end p-2 text-sm text-muted-foreground">Scroll to see Nordlund &amp; Co in numbers.</p>
      <RevealGroup render={<ul />} className="grid grid-cols-2 gap-2 pt-3">
        {numbers.map((item) => (
          <Reveal key={item.figure} render={<li />} className="rounded-xl bg-card p-4 text-card-foreground">
            <span className="block text-lg font-semibold">{item.figure}</span>
            <span className="block text-sm text-muted-foreground">{item.text}</span>
          </Reveal>
        ))}
      </RevealGroup>
    </div>
  );
}
