import { ScrollProgress } from '@snitt-ui/react/scroll-progress';

const chapters = [
  { id: 'trip-pack', title: 'What to pack' },
  { id: 'trip-route', title: 'The route' },
  { id: 'trip-camp', title: 'Where to camp' },
];

export default function ScrollProgressTrackOnly() {
  return (
    <div className="w-full max-w-md overflow-hidden rounded-xl bg-card text-card-foreground">
      <ScrollProgress sections={chapters} className="px-4 pt-1" />
      <div tabIndex={0} role="region" aria-label="Kungsleden in August" className="sn-focus-inset h-48 overflow-y-auto px-4 pb-4 text-sm leading-6">
        {chapters.map((chapter) => (
          <section key={chapter.id} id={chapter.id} aria-label={chapter.title} className="pt-3">
            <h3 className="font-medium">{chapter.title}</h3>
            <p className="text-muted-foreground">
              Four days from Abisko to Nikkaluokta. Huts are a day apart, water is everywhere and the weather turns
              fast, so keep a warm layer at the top of your pack.
            </p>
            <p className="mt-2 text-muted-foreground">
              Book boat crossings before you leave, and tell someone when you expect to be back.
            </p>
          </section>
        ))}
      </div>
    </div>
  );
}
