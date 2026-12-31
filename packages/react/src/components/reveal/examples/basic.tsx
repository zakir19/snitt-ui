import { Reveal } from '@snitt-ui/react/reveal';

const chapters = [
  {
    title: 'Made to be mended',
    text: 'Every seam on the Fjäll shell can be opened and sewn again. We keep the fabric for each season for ten years, so a patch matches.',
  },
  {
    title: 'Sewn in Borås',
    text: 'Twelve people cut and sew the jackets two streets from the warehouse. You can visit on Fridays.',
  },
  {
    title: 'Send it back to us',
    text: 'When you are done with it, we repair it and sell it again, and you get a voucher for a fifth of the price.',
  },
];

export default function RevealBasic() {
  return (
    <div tabIndex={0} role="region" aria-label="About the Fjäll shell" className="sn-focus h-64 w-full max-w-sm overflow-y-auto rounded-xl bg-muted p-3">
      <div className="flex h-60 flex-col justify-end p-2">
        <h3 className="text-lg font-semibold">The Fjäll shell</h3>
        <p className="text-sm text-muted-foreground">A jacket for twenty winters. Scroll to see how.</p>
      </div>
      <div className="space-y-3 pt-3">
        {chapters.map((chapter) => (
          <Reveal key={chapter.title} render={<section />} className="rounded-xl bg-card p-4 text-card-foreground">
            <h4 className="font-medium">{chapter.title}</h4>
            <p className="mt-1 text-sm text-muted-foreground">{chapter.text}</p>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
