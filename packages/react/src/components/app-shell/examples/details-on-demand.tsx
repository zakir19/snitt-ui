import { AppShell, AppShellAside, AppShellMain } from '@snitt-ui/react/app-shell';
import { Button } from '@snitt-ui/react/button';
import { useState } from 'react';

const staff = [
  { name: 'Maja Lindqvist', role: 'Shop manager', email: 'maja@nordlund.example' },
  { name: 'Aksel Berg', role: 'Warehouse', email: 'aksel@nordlund.example' },
  { name: 'Noor Haddad', role: 'Customer service', email: 'noor@nordlund.example' },
  { name: 'Jonas Ek', role: 'Buyer', email: 'jonas@nordlund.example' },
];

export default function AppShellDetailsOnDemand() {
  const [picked, setPicked] = useState(staff[0]);
  const [open, setOpen] = useState(false);

  return (
    <AppShell className="h-96" asideOpen={open} onAsideOpenChange={setOpen} asideDrawerQuery="(max-width: 639px)">
      <AppShellMain render={<div />}>
        <ul className="grid gap-1 p-2">
          {staff.map((person) => (
            <li key={person.name} className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm">
              <span className="min-w-0 flex-1 truncate font-medium">{person.name}</span>
              <Button
                variant="outline"
                size="sm"
                aria-label={`Details for ${person.name}`}
                onClick={() => {
                  setPicked(person);
                  setOpen(true);
                }}
              >
                Details
              </Button>
            </li>
          ))}
        </ul>
      </AppShellMain>
      <AppShellAside>
        <div className="grid justify-items-start gap-2 p-4 text-sm">
          <h3 className="font-semibold">{picked?.name}</h3>
          <p className="text-muted-foreground">{picked?.role}</p>
          <p className="wrap-anywhere">{picked?.email}</p>
          <Button variant="secondary" size="sm" onClick={() => setOpen(false)}>
            Close details
          </Button>
        </div>
      </AppShellAside>
    </AppShell>
  );
}
