import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';

export default function ButtonLoading() {
  const [saving, setSaving] = useState(false);

  function save() {
    setSaving(true);
    setTimeout(() => setSaving(false), 2000);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button loading={saving} onClick={save}>
        Save changes
      </Button>
      <Button variant="secondary" loading loadingText="Publishing…">
        Publish
      </Button>
    </div>
  );
}
