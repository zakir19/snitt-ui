import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { TransferList, type TransferItem } from '@snitt-ui/react/transfer-list';

const products: TransferItem[] = [
  { value: 'shell', label: 'Shell jacket' },
  { value: 'fleece', label: 'Fleece sweater' },
  { value: 'boots', label: 'Hiking boots' },
  { value: 'bottle', label: 'Steel bottle' },
  { value: 'tent', label: 'Two person tent' },
];

export default function TransferListForm() {
  const [saved, setSaved] = useState('');
  return (
    <form
      className="grid w-full max-w-2xl min-w-0 gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(new FormData(event.currentTarget).getAll('sale').join(', ') || 'nothing');
      }}
    >
      <TransferList items={products} name="sale" sourceTitle="Products" targetTitle="In the sale" />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit">Save sale</Button>
        <p role="status" className="text-sm text-muted-foreground">
          {saved ? `Saved: ${saved}` : null}
        </p>
      </div>
    </form>
  );
}
