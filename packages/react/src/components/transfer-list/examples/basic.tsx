import { useState } from 'react';
import { TransferList, type TransferItem } from '@snitt-ui/react/transfer-list';

const staff: TransferItem[] = [
  { value: 'maja', label: 'Maja Lindqvist' },
  { value: 'aksel', label: 'Aksel Berg' },
  { value: 'noor', label: 'Noor Haddad' },
  { value: 'jonas', label: 'Jonas Ek' },
  { value: 'elin', label: 'Elin Sandberg' },
  { value: 'omar', label: 'Omar Nyström' },
  { value: 'saga', label: 'Saga Holm' },
  { value: 'viktor', label: 'Viktor Lund' },
];

export default function TransferListBasic() {
  const [value, setValue] = useState(['noor']);
  return (
    <TransferList
      items={staff}
      value={value}
      onValueChange={setValue}
      sourceTitle="Staff"
      targetTitle="Weekend shift"
      className="max-w-2xl"
    />
  );
}
