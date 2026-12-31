export interface Customer {
  value: string;
  label: string;
  email: string;
  address: string;
}

export interface Product {
  name: string;
  price: number;
  vat: string;
}

export interface Line {
  id: string;
  name: string;
  quantity: number;
  price: number;
  /** The VAT rate in percent, as text because a select works with text. */
  vat: string;
}

export const CUSTOMERS: Customer[] = [
  { value: 'are', label: 'Åre Ski School', email: 'accounts@areski.example', address: 'Byvägen 12, 837 52 Åre' },
  { value: 'sigrid', label: 'Sigrid Holm', email: 'sigrid@holm.example', address: 'Kungsgatan 4, 903 25 Umeå' },
  { value: 'club', label: 'Umeå Outdoor Club', email: 'treasurer@umeoutdoor.example', address: 'Strandpromenaden 8, 903 30 Umeå' },
  { value: 'elin', label: 'Elin Sandberg', email: 'elin@sandberg.example', address: 'Storgatan 21, 831 30 Östersund' },
];

/** Prices are without VAT. */
export const PRODUCTS: Product[] = [
  { name: 'Fjäll shell jacket', price: 1996, vat: '25' },
  { name: 'Wool base layer', price: 520, vat: '25' },
  { name: 'Merino socks, two pairs', price: 144, vat: '25' },
  { name: 'Day pack, 22 litres', price: 712, vat: '25' },
  { name: 'Zip repair', price: 320, vat: '25' },
];

export const RATES = [
  { value: '25', label: '25%' },
  { value: '12', label: '12%' },
  { value: '6', label: '6%' },
  { value: '0', label: '0%' },
];

export const FIRST_LINES: Line[] = [
  { id: 'jacket', name: 'Fjäll shell jacket', quantity: 8, price: 1996, vat: '25' },
  { id: 'base', name: 'Wool base layer', quantity: 8, price: 520, vat: '25' },
  { id: 'zip', name: 'Zip repair', quantity: 3, price: 320, vat: '25' },
];

export interface Totals {
  net: number;
  vat: { rate: string; amount: number }[];
  total: number;
}

export function totalsOf(lines: Line[]): Totals {
  const net = lines.reduce((sum, line) => sum + line.quantity * line.price, 0);
  const vat = RATES.map(({ value }) => ({
    rate: value,
    amount: lines.filter((line) => line.vat === value).reduce((sum, line) => sum + (line.quantity * line.price * Number(value)) / 100, 0),
  })).filter((row) => row.amount > 0);
  return { net, vat, total: vat.reduce((sum, row) => sum + row.amount, net) };
}
