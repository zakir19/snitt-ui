'use client';

import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Switch } from '@snitt-ui/react/switch';
import { useEffect, useRef, useState } from 'react';

export default function SwitchPending() {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <Field orientation="inline">
      <Switch
        checked={open}
        pending={saving}
        onCheckedChange={(next) => {
          setOpen(next);
          setSaving(true);
          // Your request goes here. Set the old value back if it fails.
          timer.current = setTimeout(() => setSaving(false), 1600);
        }}
      />
      <FieldLabel>Shop is open for orders</FieldLabel>
    </Field>
  );
}
