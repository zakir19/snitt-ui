'use client';

import { Editable } from '@snitt-ui/react/editable';
import { useState } from 'react';

/** Stands in for your request. It refuses a name that is already taken. */
function store(name: string) {
  return new Promise<void>((resolve, reject) => {
    setTimeout(() => {
      if (name.trim().toLowerCase() === 'summer 2026') reject(new Error('“Summer 2026” already exists. Choose another name.'));
      else resolve();
    }, 900);
  });
}

export default function SavingEditable() {
  const [name, setName] = useState('Autumn 2026');
  return (
    <div className="grid w-full max-w-sm gap-1">
      <p className="m-0 text-sm text-muted-foreground">Collection</p>
      <Editable label="collection name" value={name} onValueChange={setName} onSave={store} />
    </div>
  );
}
