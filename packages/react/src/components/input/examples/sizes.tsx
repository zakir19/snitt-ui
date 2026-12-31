import { Input } from '@snitt/react/input';

export default function InputSizes() {
  return (
    <div className="grid max-w-sm gap-3">
      <Input size="sm" aria-label="Small" placeholder="Small" />
      <Input aria-label="Default" placeholder="Default" />
      <Input size="lg" aria-label="Large" placeholder="Large" />
    </div>
  );
}
