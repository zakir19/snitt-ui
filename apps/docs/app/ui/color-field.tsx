import { useId } from 'react';

/** The browser's own colour picker. It is small, and everybody has one. */
export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        id={id}
        type="color"
        value={value.startsWith('#') ? value : '#1a56db'}
        onChange={(event) => onChange(event.currentTarget.value)}
        className="h-9 w-14 cursor-pointer rounded-lg border border-input bg-transparent p-1 sn-focus"
      />
    </div>
  );
}
