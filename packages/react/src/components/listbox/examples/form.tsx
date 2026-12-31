'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@snitt-ui/react/button';
import { Listbox, ListboxItem } from '@snitt-ui/react/listbox';

export default function ListboxForm() {
  const [saved, setSaved] = useState('');
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const days = new FormData(event.currentTarget).getAll('day');
    setSaved(days.length ? `Saved: ${days.join(', ')}` : 'Saved with no days');
  }
  return (
    <form className="grid max-w-xs gap-3" onSubmit={save}>
      <Listbox name="day" multiple aria-label="Delivery days" defaultValue={['Tuesday', 'Wednesday']}>
        {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((day) => (
          <ListboxItem key={day} value={day}>
            {day}
          </ListboxItem>
        ))}
      </Listbox>
      <Button type="submit" className="w-fit">
        Save delivery days
      </Button>
      <p role="status" className="text-sm text-muted-foreground">
        {saved}
      </p>
    </form>
  );
}
