import { EmojiPicker, EmojiPickerFooter, EmojiPickerList, type Emoji } from '@snitt-ui/react/emoji-picker';

const reactions: Emoji[] = [
  { emoji: '👍', name: 'agreed', group: 'Team reactions', tones: true },
  { emoji: '✅', name: 'done', group: 'Team reactions' },
  { emoji: '👀', name: 'looking into it', group: 'Team reactions' },
  { emoji: '📦', name: 'packed', group: 'Team reactions' },
  { emoji: '🚚', name: 'sent', group: 'Team reactions' },
  { emoji: '🧵', name: 'needs repair', group: 'Team reactions' },
  { emoji: '🙏', name: 'thank you', group: 'Team reactions', tones: true },
  { emoji: '🎉', name: 'well done', group: 'Team reactions' },
];

export default function EmojiPickerCustom() {
  return (
    <EmojiPicker data={reactions} columns={4} storageKey={null} className="w-56">
      <EmojiPickerList className="h-28" />
      <EmojiPickerFooter />
    </EmojiPicker>
  );
}
