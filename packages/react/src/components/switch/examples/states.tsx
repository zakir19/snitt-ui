import { Switch } from '@snitt-ui/react/switch';

export default function SwitchStates() {
  return (
    <div className="grid justify-items-start gap-3">
      {(['default', 'sm'] as const).map((size) => (
        <div key={size} className="flex flex-wrap items-center gap-3">
          <Switch size={size} aria-label={`Off, ${size}`} />
          <Switch size={size} aria-label={`On, ${size}`} defaultChecked />
          <Switch size={size} aria-label={`Saving, off, ${size}`} pending />
          <Switch size={size} aria-label={`Saving, on, ${size}`} pending defaultChecked />
          <Switch size={size} aria-label={`Disabled, off, ${size}`} disabled />
          <Switch size={size} aria-label={`Disabled, on, ${size}`} disabled defaultChecked />
        </div>
      ))}
    </div>
  );
}
