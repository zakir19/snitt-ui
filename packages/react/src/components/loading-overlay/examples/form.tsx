import { Button } from '@snitt-ui/react/button';
import { LoadingOverlay } from '@snitt-ui/react/loading-overlay';
import { useEffect, useState } from 'react';

export default function LoadingOverlayForm() {
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!saving) return;
    const timer = setTimeout(() => setSaving(false), 1600);
    return () => clearTimeout(timer);
  }, [saving]);

  return (
    <LoadingOverlay loading={saving} label="Saving customer" className="w-full max-w-sm">
      <form
        className="grid gap-3 rounded-xl bg-card p-4 text-card-foreground"
        onSubmit={(event) => {
          event.preventDefault();
          setSaving(true);
        }}
      >
        <label className="grid gap-1.5 text-sm font-medium">
          Email
          <input className="sn-well h-9 px-3 font-normal" type="email" defaultValue="maja@nordlund.example" />
        </label>
        <Button type="submit" className="justify-self-start">
          Save customer
        </Button>
      </form>
    </LoadingOverlay>
  );
}
