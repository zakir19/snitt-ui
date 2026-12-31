import { ScrollArea } from '@snitt-ui/react/scroll-area';

const activity = [
  ['Maja Lindqvist', 'packed order 1042'],
  ['Aksel Berg', 'refunded a pair of trail boots'],
  ['Noor Haddad', 'added 40 wool socks to stock'],
  ['Jonas Ek', 'answered a question about sizes'],
  ['Maja Lindqvist', 'sent invoice 2208'],
  ['Noor Haddad', 'changed the price of the day pack'],
  ['Aksel Berg', 'printed 6 shipping labels'],
  ['Jonas Ek', 'closed the returns for week 50'],
  ['Maja Lindqvist', 'invited a new colleague'],
  ['Noor Haddad', 'ordered more wind anoraks'],
];

export default function ScrollAreaBasic() {
  return (
    <ScrollArea className="h-56 w-full max-w-xs rounded-xl bg-card" viewportProps={{ 'aria-label': 'Activity' }}>
      <ul className="grid gap-3 p-4 text-sm">
        {activity.map(([who, what]) => (
          <li key={what}>
            <span className="font-medium">{who}</span> <span className="text-muted-foreground">{what}</span>
          </li>
        ))}
      </ul>
    </ScrollArea>
  );
}
