'use client';

import { PackageIcon, PlusIcon, SearchIcon, SettingsIcon, UserIcon, UsersIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandFooter,
  CommandInput,
  CommandList,
  type CommandEntry,
} from '@snitt-ui/react/command';
import { Kbd } from '@snitt-ui/react/kbd';

export default function CommandDialogExample() {
  const [last, setLast] = useState('');
  const commands: CommandEntry[] = [
    { value: 'new-order', label: 'New order', group: 'Actions', icon: <PlusIcon />, shortcut: 'mod+o', keywords: ['create', 'sale'] },
    { value: 'new-customer', label: 'Add customer', group: 'Actions', icon: <UserIcon />, keywords: ['create', 'contact'] },
    { value: 'orders', label: 'Orders', group: 'Go to', icon: <PackageIcon />, keywords: ['sales'] },
    { value: 'customers', label: 'Customers', group: 'Go to', icon: <UsersIcon /> },
    { value: 'settings', label: 'Shop settings', group: 'Go to', icon: <SettingsIcon />, keywords: ['preferences'] },
  ];

  return (
    <div className="grid justify-items-start gap-3">
      <CommandDialog
        trigger={
          <Button variant="outline">
            <SearchIcon />
            Search the shop
            <Kbd keys="mod+k" />
          </Button>
        }
      >
        <Command items={commands} onRun={(command) => setLast(command.label)}>
          <CommandInput />
          <CommandList />
          <CommandEmpty />
          <CommandFooter />
        </Command>
      </CommandDialog>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {last ? `You chose ${last}.` : 'Nothing chosen yet.'}
      </p>
    </div>
  );
}
