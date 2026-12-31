import { StatusIcon } from '@snitt-ui/react/status-icon';

const STATES = [
  ['idle', 'Waiting'],
  ['pending', 'Running'],
  ['success', 'Done'],
  ['warning', 'Needs a look'],
  ['error', 'Failed'],
] as const;

export default function StatusIconStates() {
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
      {STATES.map(([status, text]) => (
        <li key={status} className="flex items-center gap-2">
          <StatusIcon status={status} className="size-5" />
          {text}
        </li>
      ))}
    </ul>
  );
}
