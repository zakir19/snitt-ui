import { PackageIcon, PaletteIcon, UserIcon } from 'lucide-react';
import { Command, CommandEmpty, CommandFooter, CommandInput, CommandList, type CommandEntry } from '@snitt-ui/react/command';

const staff = ['Maja Lindqvist', 'Aksel Berg', 'Noor Haddad', 'Jonas Ek'];

const commands: CommandEntry[] = [
  {
    value: 'assign',
    label: 'Assign order to',
    icon: <UserIcon />,
    commands: staff.map((name) => ({ value: name, label: name, icon: <UserIcon /> })),
  },
  {
    value: 'status',
    label: 'Set status',
    icon: <PackageIcon />,
    commands: ['Packing', 'Shipped', 'Delivered', 'Returned'].map((name) => ({ value: name, label: name })),
  },
  {
    value: 'theme',
    label: 'Change theme',
    icon: <PaletteIcon />,
    commands: ['Light', 'Dark', 'Follow the system'].map((name) => ({ value: name, label: name })),
  },
];

export default function CommandPages() {
  return (
    <Command items={commands} className="max-w-md rounded-2xl border border-transparent bg-popover shadow-lg [--command-height:13rem]">
      <CommandInput />
      <CommandList />
      <CommandEmpty />
      <CommandFooter />
    </Command>
  );
}
