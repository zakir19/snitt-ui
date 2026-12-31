import { Button } from '@snitt/react/button';

export default function ButtonDisabled() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button disabled>Publish</Button>
      <Button variant="outline" disabled focusableWhenDisabled>
        Still in the tab order
      </Button>
    </div>
  );
}
