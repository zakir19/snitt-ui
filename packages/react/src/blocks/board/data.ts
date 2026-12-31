import type { KanbanOrder } from '@snitt-ui/react/kanban';

/** Stands in for the day the page is opened. Use `today()` from `@snitt-ui/react/lib/dates` with real data. */
export const TODAY = '2026-06-10';

export const staff = ['Maja Lindqvist', 'Aksel Berg', 'Noor Haddad', 'Jonas Ek'];

export const stages = [
  { value: 'received', label: 'Received' },
  { value: 'parts', label: 'Waiting for parts' },
  { value: 'bench', label: 'On the bench' },
  { value: 'ready', label: 'Ready to collect' },
];

export interface Step {
  label: string;
  done: boolean;
}

export interface Repair {
  id: string;
  title: string;
  item: string;
  customer: string;
  who: string;
  due: string;
  note: string;
  steps: Step[];
}

/** Every repair goes through the same three checks. `done` counts how many are ticked. */
export const steps = (done: number): Step[] =>
  ['Photograph the damage', 'Do the repair', 'Test it and pack it'].map((label, index) => ({ label, done: index < done }));

const repair = (
  id: string,
  title: string,
  item: string,
  customer: string,
  who: string,
  due: string,
  done: number,
  note = '',
): Repair => ({ id, title, item, customer, who, due, note, steps: steps(done) });

export const repairs: Repair[] = [
  repair('r-214', 'Replace the zip', 'Fjäll shell jacket', 'Ingrid Sund', 'Noor Haddad', '2026-06-12', 1, 'The main zip splits from the bottom.'),
  repair('r-215', 'Patch a torn cuff', 'Skog wool sweater', 'Olof Ström', 'Maja Lindqvist', '2026-06-17', 0),
  repair('r-216', 'Reproof the flysheet', 'Vind two-person tent', 'Karin Holm', 'Jonas Ek', '2026-06-19', 0),
  repair('r-209', 'Resole both boots', 'Berg hiking boots', 'Per Nyström', 'Aksel Berg', '2026-06-08', 1, 'New soles are ordered. They should arrive on Thursday.'),
  repair('r-211', 'Fit a new pole section', 'Vind two-person tent', 'Sara Öberg', 'Jonas Ek', '2026-06-15', 1),
  repair('r-207', 'Restitch a shoulder strap', 'Trek 40 backpack', 'Lars Ahl', 'Aksel Berg', '2026-06-10', 2),
  repair('r-208', 'Refill the down collar', 'Norr down parka', 'Emma Lund', 'Noor Haddad', '2026-06-11', 1),
  repair('r-212', 'Replace two snap buttons', 'Å rain cape', 'Nils Ek', 'Maja Lindqvist', '2026-06-16', 2),
  repair('r-204', 'Tape two leaking seams', 'Fjäll shell trousers', 'Anna Berglund', 'Noor Haddad', '2026-06-09', 3),
  repair('r-205', 'Darn a worn heel', 'Skog wool socks', 'Johan Vik', 'Maja Lindqvist', '2026-06-10', 3),
];

export const start: KanbanOrder = {
  received: ['r-214', 'r-215', 'r-216'],
  parts: ['r-209', 'r-211'],
  bench: ['r-207', 'r-208', 'r-212'],
  ready: ['r-204', 'r-205'],
};
