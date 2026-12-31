import { StatusDot, type Status } from '@snitt-ui/react/status-dot';

const STAFF: [string, Status, string][] = [
  ['Maja Lindqvist', 'online', 'Online'],
  ['Aksel Berg', 'away', 'Away'],
  ['Noor Haddad', 'busy', 'In a meeting'],
  ['Jonas Ek', 'offline', 'Offline'],
];

export default function StatusDotStaff() {
  return (
    <ul className="grid w-full max-w-xs gap-2 text-sm">
      {STAFF.map(([name, status, word]) => (
        <li key={name} className="flex items-center gap-2">
          <StatusDot status={status} label="" />
          <span className="min-w-0 flex-1">{name}</span>
          <span className="text-muted-foreground">{word}</span>
        </li>
      ))}
    </ul>
  );
}
