import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@snitt-ui/react/table';
import type { Customer, Line, Totals } from './data.ts';

export interface PaperProps {
  customer: Customer | null;
  lines: Line[];
  totals: Totals;
  issued: string;
  due: string;
  note: string;
  money: (value: number) => string;
}

/** The invoice as the customer will read it. */
export function Paper({ customer, lines, totals, issued, due, note, money }: PaperProps) {
  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <p className="text-muted-foreground">Billed to</p>
          <p className="font-medium wrap-anywhere">{customer?.label ?? 'No customer yet'}</p>
          {customer ? <p className="wrap-anywhere">{customer.address}</p> : null}
        </div>
        <dl className="grid grid-cols-[auto_1fr] content-start gap-x-4 sm:justify-self-end">
          <dt className="text-muted-foreground">Issued</dt>
          <dd className="text-end">{issued}</dd>
          <dt className="text-muted-foreground">Due</dt>
          <dd className="text-end">{due}</dd>
        </dl>
      </div>
      <Table stack aria-label="What is on the invoice">
        <TableHeader>
          <TableRow>
            <TableHead>Description</TableHead>
            <TableHead numeric>Quantity</TableHead>
            <TableHead numeric>Price</TableHead>
            <TableHead numeric>VAT</TableHead>
            <TableHead numeric>Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lines.map((line) => (
            <TableRow key={line.id}>
              <TableCell className="font-medium">{line.name || 'No description'}</TableCell>
              <TableCell numeric label="Quantity">
                {line.quantity}
              </TableCell>
              <TableCell numeric label="Price">
                {money(line.price)}
              </TableCell>
              <TableCell numeric label="VAT">
                {line.vat}%
              </TableCell>
              <TableCell numeric label="Amount">
                {money(line.quantity * line.price)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <dl className="ms-auto grid w-full max-w-64 grid-cols-[1fr_auto] gap-x-4 gap-y-1 tabular-nums">
        <dt>Without VAT</dt>
        <dd className="text-end">{money(totals.net)}</dd>
        {totals.vat.map((row) => (
          <div key={row.rate} className="contents">
            <dt>VAT {row.rate}%</dt>
            <dd className="text-end">{money(row.amount)}</dd>
          </div>
        ))}
        <dt className="mt-2 text-base font-semibold">To pay</dt>
        <dd className="mt-2 text-end text-base font-semibold">{money(totals.total)}</dd>
      </dl>
      {note.trim() ? <p className="whitespace-pre-wrap wrap-anywhere">{note}</p> : null}
    </div>
  );
}
