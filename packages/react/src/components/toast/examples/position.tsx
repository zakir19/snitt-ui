import { Button } from '@snitt-ui/react/button';
import { toast, Toaster, type ToastPosition } from '@snitt-ui/react/toast';
import { useState } from 'react';

const POSITIONS: { value: ToastPosition; label: string }[] = [
  { value: 'top-start', label: 'Top start' },
  { value: 'top-center', label: 'Top centre' },
  { value: 'top-end', label: 'Top end' },
  { value: 'bottom-start', label: 'Bottom start' },
  { value: 'bottom-center', label: 'Bottom centre' },
  { value: 'bottom-end', label: 'Bottom end' },
];

export default function ToastPositions() {
  const [position, setPosition] = useState<ToastPosition>('bottom-end');
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {POSITIONS.map((item) => (
        <Button
          key={item.value}
          variant="outline"
          aria-pressed={position === item.value}
          className="aria-pressed:sn-loose aria-pressed:border-foreground"
          onClick={() => {
            setPosition(item.value);
            toast(`Order 1042 packed`, { id: 'packed', description: item.label });
          }}
        >
          {item.label}
        </Button>
      ))}
      <Toaster position={position} />
    </div>
  );
}
