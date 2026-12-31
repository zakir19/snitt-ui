import { TransferList, type TransferItem } from '@snitt-ui/react/transfer-list';

const columns: TransferItem[] = [
  { value: 'order', label: 'Order number', description: 'Always shown', disabled: true },
  { value: 'customer', label: 'Customer', description: 'Name and email' },
  { value: 'total', label: 'Total', description: 'With tax, in kronor' },
  { value: 'status', label: 'Status', description: 'Paid, packed or sent' },
  { value: 'country', label: 'Country', description: 'Where it goes' },
  { value: 'date', label: 'Date', description: 'When it was placed' },
];

export default function TransferListDetails() {
  return (
    <TransferList
      items={columns}
      defaultValue={['order', 'customer', 'total']}
      sourceTitle="Hidden columns"
      targetTitle="Shown columns"
      searchable={false}
      className="max-w-2xl"
    />
  );
}
