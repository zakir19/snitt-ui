import { Button } from '@snitt-ui/react/button';
import { EmojiPicker } from '@snitt-ui/react/emoji-picker';
import { Input } from '@snitt-ui/react/input';
import { Popover, PopoverContent, PopoverTrigger } from '@snitt-ui/react/popover';
import { SmilePlusIcon } from 'lucide-react';
import { useState } from 'react';

export default function EmojiPickerInPopover() {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('Order 1042 is packed');
  return (
    <div className="flex w-full max-w-sm gap-2">
      <Input aria-label="Note to Noor Haddad" value={note} onChange={(event) => setNote(event.target.value)} />
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger render={<Button variant="outline" size="icon" aria-label="Add emoji" />}>
          <SmilePlusIcon aria-hidden="true" />
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto p-0" aria-label="Emoji">
          <EmojiPicker
            className="bg-popover"
            onEmojiSelect={(emoji) => {
              setNote((current) => `${current} ${emoji}`);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
