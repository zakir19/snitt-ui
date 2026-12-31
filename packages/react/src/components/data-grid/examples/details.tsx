import { DataGrid, dataGridColumns } from '@snitt-ui/react/data-grid';

interface Staff {
  name: string;
  team: string;
  role: string;
  email: string;
  started: string;
  note: string;
}

const staff: Staff[] = [
  { name: 'Maja Lindqvist', team: 'shop', role: 'Store lead', email: 'maja@nordlund.example', started: '2021-03-01', note: 'Opens the Göteborg shop on Saturdays.' },
  { name: 'Aksel Berg', team: 'warehouse', role: 'Packer', email: 'aksel@nordlund.example', started: '2023-08-14', note: 'Runs the returns desk.' },
  { name: 'Noor Haddad', team: 'support', role: 'Support lead', email: 'noor@nordlund.example', started: '2022-01-10', note: 'Answers in Swedish, English and Arabic.' },
  { name: 'Jonas Ek', team: 'warehouse', role: 'Buyer', email: 'jonas@nordlund.example', started: '2020-11-02', note: 'Orders for the winter range.' },
  { name: 'Elin Sjöberg', team: 'shop', role: 'Seller', email: 'elin@nordlund.example', started: '2025-05-19', note: 'Knows the ski wax shelf.' },
];

const column = dataGridColumns<Staff>();
const columns = [
  column('name', { header: 'Name', rowHeader: true, hideable: false }),
  column('team', {
    header: 'Team',
    type: 'select',
    options: [
      { value: 'shop', label: 'Shop' },
      { value: 'warehouse', label: 'Warehouse' },
      { value: 'support', label: 'Support' },
    ],
  }),
  column('role', { header: 'Role' }),
  column('email', { header: 'Email', width: 240 }),
  column('started', { header: 'Started', type: 'date' }),
];

export default function DataGridDetails() {
  return (
    <DataGrid
      aria-label="Staff"
      data={staff}
      columns={columns}
      getRowId={(person) => person.email}
      initialState={{ columnPinning: { start: ['name'], end: [] } }}
      renderDetail={(person) => <p className="text-muted-foreground">{person.note}</p>}
      toolbar
    />
  );
}
