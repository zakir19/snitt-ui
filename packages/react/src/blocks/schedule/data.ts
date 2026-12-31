/** Stands in for the moment the page is opened. Leave `now` off the calendar with real data. */
export const NOW = '2026-06-10T11:20';

/** `tone` is the colour of a person's bookings. */
export const staff = [
  { name: 'Aksel Berg', tone: 1 },
  { name: 'Noor Haddad', tone: 3 },
  { name: 'Jonas Ek', tone: 4 },
  { name: 'Maja Lindqvist', tone: 2 },
] as const;

export interface Booking {
  id: string;
  job: string;
  item: string;
  customer: string;
  who: string;
  /** A day and a time, as `2026-06-10T09:00`. */
  start: string;
  end: string;
}

const booking = (id: string, day: number, from: string, to: string, who: string, job: string, item: string, customer: string): Booking => {
  const date = `2026-06-${String(day).padStart(2, '0')}`;
  return { id, job, item, customer, who, start: `${date}T${from}`, end: `${date}T${to}` };
};

const AKSEL = 'Aksel Berg';
const NOOR = 'Noor Haddad';
const JONAS = 'Jonas Ek';
const MAJA = 'Maja Lindqvist';

export const bookings: Booking[] = [
  booking('b1', 8, '08:00', '10:00', AKSEL, 'Boot resole', 'Berg hiking boots', 'Per Nyström'),
  booking('b2', 8, '10:00', '11:00', NOOR, 'Zip check', 'Fjäll shell jacket', 'Ingrid Sund'),
  booking('b3', 8, '13:00', '15:00', JONAS, 'Tent pole', 'Vind two-person tent', 'Sara Öberg'),
  booking('b4', 9, '09:00', '11:00', NOOR, 'Seam taping', 'Fjäll shell trousers', 'Anna Berglund'),
  booking('b5', 9, '13:00', '14:00', MAJA, 'Snap buttons', 'Å rain cape', 'Nils Ek'),
  booking('b6', 10, '08:00', '09:00', JONAS, 'Reproofing', 'Vind two-person tent', 'Karin Holm'),
  booking('b7', 10, '10:00', '12:00', AKSEL, 'Strap stitching', 'Trek 40 backpack', 'Lars Ahl'),
  booking('b8', 10, '14:00', '16:00', NOOR, 'Down refill', 'Norr down parka', 'Emma Lund'),
  booking('b9', 11, '09:00', '10:00', MAJA, 'Cuff patch', 'Skog wool sweater', 'Olof Ström'),
  booking('b10', 11, '11:00', '12:00', NOOR, 'Zip replacement', 'Fjäll shell jacket', 'Ingrid Sund'),
  booking('b11', 11, '13:00', '15:00', AKSEL, 'Sole fitting', 'Berg hiking boots', 'Per Nyström'),
  booking('b12', 12, '10:00', '11:00', JONAS, 'Buckle swap', 'Trek 40 backpack', 'Johan Vik'),
  booking('b13', 12, '13:00', '14:00', MAJA, 'Pick-up fitting', 'Berg hiking boots', 'Per Nyström'),
  booking('b14', 16, '09:00', '11:00', AKSEL, 'Boot resole', 'Berg hiking boots', 'Eva Nord'),
  booking('b15', 18, '13:00', '14:00', NOOR, 'Seam taping', 'Fjäll shell jacket', 'Karl Sten'),
];
