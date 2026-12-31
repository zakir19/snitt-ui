import { useState } from 'react';
import { Message, MessageContent, type MessageStatus } from '@snitt-ui/react/message';

export default function MessageStates() {
  const [status, setStatus] = useState<MessageStatus>('failed');

  function retry() {
    setStatus('pending');
    setTimeout(() => setStatus('complete'), 1200);
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4">
      <Message from="user" status="pending">
        <MessageContent>Send Jonas the delivery times.</MessageContent>
      </Message>
      <Message from="assistant" status="stopped" onRetry={() => {}}>
        <MessageContent>Here are the times for this week. Monday 08:00 to 12:00, Tuesday</MessageContent>
      </Message>
      <Message from="user" status={status} error="Check your connection." onRetry={retry}>
        <MessageContent>Add Wednesday as well.</MessageContent>
      </Message>
    </div>
  );
}
