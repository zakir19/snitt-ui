import { Button } from '@snitt-ui/react/button';
import { Separator } from '@snitt-ui/react/separator';
import { useState } from 'react';

export default function SeparatorArrives() {
  const [reply, setReply] = useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3 text-sm">
      <p>Can you hold the jacket until Friday?</p>
      {reply ? (
        <>
          <Separator draw decorative={false}>
            New
          </Separator>
          <p>Yes, it is behind the counter.</p>
        </>
      ) : null}
      <Button variant="outline" size="sm" onClick={() => setReply(!reply)}>
        {reply ? 'Clear the reply' : 'Get the reply'}
      </Button>
    </div>
  );
}
