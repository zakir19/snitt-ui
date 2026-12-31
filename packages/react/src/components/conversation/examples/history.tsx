import { useState } from 'react';
import { Conversation, ConversationContent, ConversationScrollButton } from '@snitt-ui/react/conversation';
import { Message, MessageContent } from '@snitt-ui/react/message';
import { Spinner } from '@snitt-ui/react/spinner';

const people = ['Maja', 'Aksel', 'Noor', 'Jonas'];
const line = (number: number) => `${people[number % 4]} packed order ${4000 + number}.`;

export default function ConversationHistory() {
  const [first, setFirst] = useState(380);
  const [loading, setLoading] = useState(false);

  function loadOlder() {
    if (loading || first <= 0) return;
    setLoading(true);
    setTimeout(() => {
      setFirst((current) => Math.max(0, current - 40));
      setLoading(false);
    }, 600);
  }

  return (
    <Conversation className="mx-auto h-80 max-w-xl">
      <ConversationContent onReachStart={loadOlder}>
        {first > 0 ? (
          // It keeps its height, so nothing moves when the spinner comes and goes.
          <div key="older" className="flex h-5 shrink-0 justify-center">
            {loading ? <Spinner label="Loading older messages" /> : null}
          </div>
        ) : null}
        {Array.from({ length: 420 - first }, (_, index) => (
          <Message key={first + index}>
            <MessageContent>{line(first + index)}</MessageContent>
          </Message>
        ))}
      </ConversationContent>
      <ConversationScrollButton />
    </Conversation>
  );
}
