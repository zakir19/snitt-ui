'use client';

import { Editable } from '@snitt-ui/react/editable';

export default function HeadingEditable() {
  return (
    <div className="grid w-full max-w-sm gap-1">
      <Editable label="board title" defaultValue="Winter launch" className="text-2xl font-semibold tracking-tight" />
      <p className="m-0 text-sm text-muted-foreground">12 tasks, 3 people</p>
    </div>
  );
}
