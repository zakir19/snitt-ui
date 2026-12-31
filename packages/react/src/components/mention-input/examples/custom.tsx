import { Button } from '@snitt-ui/react/button';
import { MentionHighlights, MentionList, useMentionInput } from '@snitt-ui/react/mention-input';
import { AtSignIcon } from 'lucide-react';

const staff = [
  { id: 'noor', label: 'Noor Haddad' },
  { id: 'jonas', label: 'Jonas Ek' },
];

export default function Custom() {
  const mention = useMentionInput({ triggers: [{ trigger: '@', label: 'People', items: staff }] });

  return (
    <div className="w-full max-w-md rounded-2xl sn-well p-2">
      <div className="relative isolate">
        <MentionHighlights state={mention} />
        <textarea
          {...mention.textareaProps}
          aria-label="Message"
          dir="auto"
          rows={2}
          placeholder="Message the team"
          className="relative block w-full min-w-0 resize-none field-sizing-content bg-transparent px-3 py-[7px] text-sm leading-5 wrap-break-word whitespace-pre-wrap placeholder:text-muted-foreground focus-visible:outline-none pointer-coarse:text-base" // lint-ok: outline - the box around it draws the ring
        />
        <MentionList state={mention} />
      </div>
      <Button variant="ghost" size="icon-sm" aria-label="Mention someone" onClick={() => mention.insertTrigger('@')}>
        <AtSignIcon aria-hidden="true" />
      </Button>
    </div>
  );
}
