import { ToggleGroup, ToggleGroupItem } from '@snitt-ui/react/toggle-group';
import { useState } from 'react';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function ToggleGroupBasic() {
  const [open, setOpen] = useState(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);

  return (
    <div className="grid justify-items-start gap-2">
      <p id="open-days" className="text-sm font-medium">
        The shop is open on
      </p>
      <ToggleGroup multiple size="sm" value={open} onValueChange={(days) => setOpen(days)} aria-labelledby="open-days">
        {DAYS.map((day) => (
          <ToggleGroupItem key={day} value={day} className="px-2">
            {day}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p role="status" className="text-sm text-muted-foreground">
        {open.length === 1 ? '1 day a week' : `${open.length} days a week`}
      </p>
    </div>
  );
}
