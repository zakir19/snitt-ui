import { VisuallyHidden } from '@snitt-ui/react/visually-hidden';

export default function VisuallyHiddenHeading() {
  return (
    <section aria-labelledby="stock-heading" className="rounded-xl bg-card p-4 text-sm text-card-foreground">
      <VisuallyHidden render={<h2 />} id="stock-heading">
        Stock warnings
      </VisuallyHidden>
      <p>Fjäll shell jacket, size M: 2 left.</p>
    </section>
  );
}
