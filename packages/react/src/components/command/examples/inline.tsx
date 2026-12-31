'use client';

import { FileTextIcon, MailIcon, PrinterIcon, RotateCcwIcon, TruckIcon } from 'lucide-react';
import { useState } from 'react';
import { Command, CommandEmpty, CommandInput, CommandList, type CommandEntry } from '@snitt-ui/react/command';

const commands: CommandEntry[] = [
  { value: 'invoice', label: 'Create invoice', group: 'Order 1042', icon: <FileTextIcon /> },
  { value: 'ship', label: 'Mark as shipped', group: 'Order 1042', icon: <TruckIcon />, keywords: ['send', 'dispatch'] },
  { value: 'email', label: 'Email Maja Lindqvist', group: 'Order 1042', icon: <MailIcon /> },
  { value: 'print', label: 'Print packing slip', group: 'Order 1042', icon: <PrinterIcon />, shortcut: 'mod+p' },
  { value: 'refund', label: 'Refund order', group: 'Order 1042', icon: <RotateCcwIcon />, disabled: true },
];

export default function CommandInline() {
  const [recent, setRecent] = useState<string[]>(['ship']);
  return (
    <Command
      items={commands}
      recent={recent}
      onRecentChange={setRecent}
      className="max-w-md rounded-2xl border border-transparent bg-popover shadow-lg [--command-height:17rem]"
    >
      <CommandInput placeholder="What should happen to order 1042?" />
      <CommandList />
      <CommandEmpty />
    </Command>
  );
}
