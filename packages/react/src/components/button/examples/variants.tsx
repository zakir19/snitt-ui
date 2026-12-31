import { Button } from '@snitt-ui/react/button';

export default function ButtonVariants() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>Save changes</Button>
      <Button variant="soft">Add note</Button>
      <Button variant="secondary">Duplicate</Button>
      <Button variant="outline">Export</Button>
      <Button variant="ghost">Cancel</Button>
      <Button variant="link">View history</Button>
      <Button variant="destructive">Delete order</Button>
      <Button variant="destructive-soft">Remove</Button>
    </div>
  );
}
