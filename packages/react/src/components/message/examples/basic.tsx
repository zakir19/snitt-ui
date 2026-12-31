import { RotateCcwIcon, ThumbsDownIcon, ThumbsUpIcon } from 'lucide-react';
import { useState } from 'react';
import { CopyButton } from '@snitt-ui/react/copy-button';
import { Message, MessageAction, MessageActions, MessageContent } from '@snitt-ui/react/message';

const answer = 'Order 4821 left the warehouse this morning. PostNord expects to deliver it to Aksel Berg on Thursday.';

export default function MessageBasic() {
  const [rating, setRating] = useState<'good' | 'bad'>();

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <Message from="user">
        <MessageContent>Where is order 4821?</MessageContent>
      </Message>
      <Message from="assistant">
        <MessageContent>{answer}</MessageContent>
        <MessageActions visibility="always">
          <CopyButton value={answer} variant="ghost" size="icon-sm" aria-label="Copy answer" className="text-muted-foreground" />
          <MessageAction label="Answer again" onClick={() => setRating(undefined)}>
            <RotateCcwIcon />
          </MessageAction>
          <MessageAction label="Good answer" pressed={rating === 'good'} onClick={() => setRating(rating === 'good' ? undefined : 'good')}>
            <ThumbsUpIcon />
          </MessageAction>
          <MessageAction label="Bad answer" pressed={rating === 'bad'} onClick={() => setRating(rating === 'bad' ? undefined : 'bad')}>
            <ThumbsDownIcon />
          </MessageAction>
        </MessageActions>
      </Message>
    </div>
  );
}
