import { ScrollProgress, ScrollProgressLabel, ScrollProgressTrack } from '@snitt-ui/react/scroll-progress';

const sections = [
  {
    id: 'care-wash',
    title: 'Washing a shell jacket',
    text: 'Close every zip and flap first. Wash at 30 degrees with a cleaner made for waterproof fabric, and skip the softener. Rinse twice, so nothing is left in the membrane.',
  },
  {
    id: 'care-dry',
    title: 'Drying',
    text: 'Hang it up to drip, then tumble dry on low for twenty minutes. The warmth wakes the water repellent finish.',
  },
  {
    id: 'care-proof',
    title: 'Reproofing',
    text: 'When rain stops beading on the shoulders, spray a repellent on the clean, damp jacket. Wipe off what does not soak in, then dry it with low heat. One bottle is enough for about three jackets.',
  },
  {
    id: 'care-store',
    title: 'Storing over summer',
    text: 'Store it dry, on a wide hanger, out of the sun. A jacket left stuffed in its bag for months creases where it will later wear.',
  },
];

export default function ScrollProgressBasic() {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Care guide"
      className="sn-focus h-72 w-full max-w-md scroll-pt-20 overflow-y-auto rounded-xl bg-card text-card-foreground"
    >
      <ScrollProgress sections={sections} className="sticky top-0 z-10 bg-card px-4 pt-3 pb-1">
        <ScrollProgressLabel />
        <ScrollProgressTrack />
      </ScrollProgress>
      <div className="space-y-6 px-4 pt-2 pb-6 text-sm leading-6">
        {sections.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`}>
            <h3 id={`${section.id}-title`} className="mb-1 font-medium">
              {section.title}
            </h3>
            <p className="text-muted-foreground">{section.text}</p>
            <p className="mt-2 text-muted-foreground">
              Questions about your jacket? Bring it to the shop on Götgatan and Noor will look at it with you.
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
