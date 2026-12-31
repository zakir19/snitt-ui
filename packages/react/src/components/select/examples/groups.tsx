import { HomeIcon, PackageIcon, StoreIcon } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@snitt-ui/react/select';

const methods = [
  { value: 'home', label: 'Home delivery' },
  { value: 'express', label: 'Express to the door' },
  { value: 'locker', label: 'Parcel locker' },
  { value: 'store', label: 'Gothenburg store' },
];

export default function SelectGroups() {
  return (
    <Select items={methods} defaultValue="home">
      <SelectTrigger aria-label="Delivery method" className="max-w-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>Delivered</SelectLabel>
          <SelectItem value="home" description="2 to 4 working days, free over 800 kr">
            <HomeIcon aria-hidden="true" />
            Home delivery
          </SelectItem>
          <SelectItem value="express" description="Next working day, 129 kr">
            <PackageIcon aria-hidden="true" />
            Express to the door
          </SelectItem>
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>Collected</SelectLabel>
          <SelectItem value="locker" description="Open around the clock">
            <PackageIcon aria-hidden="true" />
            Parcel locker
          </SelectItem>
          <SelectItem value="store" description="Ready within two hours">
            <StoreIcon aria-hidden="true" />
            Gothenburg store
          </SelectItem>
          <SelectItem value="stockholm" disabled description="Closed for rebuilding">
            <StoreIcon aria-hidden="true" />
            Stockholm store
          </SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
