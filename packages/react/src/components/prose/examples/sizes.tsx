import { Prose } from '@snitt-ui/react/prose';

export default function ProseSizes() {
  return (
    <div className="grid gap-6">
      <Prose size="sm">
        <h3>Small, for a sidebar</h3>
        <p>Returns are free for 30 days. Keep the receipt.</p>
      </Prose>
      <Prose size="lg">
        <h3>Large, for a long read</h3>
        <p>Returns are free for 30 days. Keep the receipt.</p>
      </Prose>
    </div>
  );
}
