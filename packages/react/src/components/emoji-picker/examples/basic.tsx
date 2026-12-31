import { EmojiPicker } from '@snitt-ui/react/emoji-picker';
import { useState } from 'react';

export default function EmojiPickerBasic() {
  const [picked, setPicked] = useState('');
  return (
    <div className="grid justify-items-start gap-3">
      <EmojiPicker onEmojiSelect={(emoji) => setPicked(emoji)} />
      <p className="text-sm text-muted-foreground" role="status">
        {picked ? `You picked ${picked}` : 'Nothing picked yet'}
      </p>
    </div>
  );
}
