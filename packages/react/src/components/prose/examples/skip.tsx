import { Button } from '@snitt-ui/react/button';
import { Prose } from '@snitt-ui/react/prose';

export default function ProseSkip() {
  return (
    <Prose className="max-w-prose">
      <p>The parka is back in stock in all sizes.</p>
      <div data-not-prose>
        <Button variant="outline">Tell me when it is on sale</Button>
      </div>
      <p>We restock the shells in March.</p>
    </Prose>
  );
}
