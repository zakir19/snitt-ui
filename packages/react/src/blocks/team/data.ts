/** Example people for Nordlund & Co. Replace them with what your accounts return. */

export const ROLES = [
  { value: 'owner', label: 'Owner', about: 'Everything, including billing and closing the shop.' },
  { value: 'admin', label: 'Admin', about: 'Runs the shop day to day and lets people in.' },
  { value: 'staff', label: 'Staff', about: 'Packs orders and looks after stock.' },
  { value: 'viewer', label: 'Viewer', about: 'Reads along, such as an accountant.' },
] as const;

export type Role = (typeof ROLES)[number]['value'];

/** Roles that can be handed out. There is one owner, and ownership is transferred, not picked. */
export const GIVEN = ROLES.filter((role) => role.value !== 'owner');

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** ISO date of the last visit. */
  seen: string;
}

export interface Invite {
  email: string;
  role: Role;
  by: string;
  /** ISO date it was sent. */
  sent: string;
}

export interface Group {
  id: string;
  name: string;
  about: string;
  members: string[];
}

export const TODAY = '2026-06-10';
/** A link in an invite stops working after this many days. */
export const LASTS = 7;
export const YOU = 'maja';

const member = (id: string, name: string, role: Role, seen: string): Member => ({
  id,
  name,
  email: `${name.toLowerCase().replace(' ', '.').replace('ö', 'o').replace('å', 'a')}@nordlund.example`,
  role,
  seen,
});

export const MEMBERS: Member[] = [
  member('maja', 'Maja Lindqvist', 'owner', TODAY),
  member('aksel', 'Aksel Berg', 'admin', TODAY),
  member('noor', 'Noor Haddad', 'admin', '2026-06-09'),
  member('jonas', 'Jonas Ek', 'staff', '2026-06-09'),
  member('elin', 'Elin Sjöberg', 'staff', '2026-06-05'),
  member('sara', 'Sara Wikström', 'staff', '2026-05-28'),
  member('oskar', 'Oskar Dahl', 'viewer', '2026-04-30'),
];

export const INVITES: Invite[] = [
  { email: 'liv.aronsson@nordlund.example', role: 'staff', by: 'Aksel Berg', sent: '2026-06-08' },
  { email: 'books@ekman-revision.example', role: 'viewer', by: 'Maja Lindqvist', sent: '2026-05-30' },
];

export const GROUPS: Group[] = [
  { id: 'warehouse', name: 'Warehouse', about: 'Gets a note when an order is paid.', members: ['jonas', 'elin', 'sara'] },
  { id: 'support', name: 'Customer support', about: 'Answers the shared inbox.', members: ['noor', 'elin'] },
  { id: 'buying', name: 'Buying', about: 'Approves new stock and supplier invoices.', members: ['maja', 'aksel'] },
];

export const PERMISSIONS = [
  {
    area: 'Orders',
    items: [
      { id: 'orders-see', label: 'See orders and customers' },
      { id: 'orders-pack', label: 'Pack and send orders' },
      { id: 'orders-refund', label: 'Refund a payment' },
    ],
  },
  {
    area: 'Products',
    items: [
      { id: 'stock-edit', label: 'Change stock levels' },
      { id: 'price-edit', label: 'Change prices' },
    ],
  },
  {
    area: 'Shop',
    items: [
      { id: 'team-invite', label: 'Invite and remove people' },
      { id: 'money-see', label: 'See payouts and invoices' },
      { id: 'billing', label: 'Change the plan and card' },
    ],
  },
] as const;

/** Which roles may do what. The owner may always do everything. */
export const ALLOWED: Record<string, Role[]> = {
  'orders-see': ['admin', 'staff', 'viewer'],
  'orders-pack': ['admin', 'staff'],
  'orders-refund': ['admin'],
  'stock-edit': ['admin', 'staff'],
  'price-edit': ['admin'],
  'team-invite': ['admin'],
  'money-see': ['admin', 'viewer'],
  billing: [],
};
