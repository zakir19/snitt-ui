import { useEffect, useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { Conversation, ConversationContent, ConversationScrollButton } from '@snitt-ui/react/conversation';
import { Message, MessageContent } from '@snitt-ui/react/message';

const reply = Array.from(
  { length: 12 },
  (_, day) =>
    `Day ${day + 1}: count the boots on shelf ${day + 1}, compare them with the stock list and write down any pair that is missing or damaged.`,
).join('\n\n');

export default function ConversationStreaming() {
  const [questions, setQuestions] = useState(0);
  const [length, setLength] = useState(reply.length);
  const writing = length < reply.length;

  useEffect(() => {
    if (!writing) return;
    const timer = setTimeout(() => setLength((current) => current + 12), 40);
    return () => clearTimeout(timer);
  }, [writing, length]);

  function ask() {
    setQuestions((count) => count + 1);
    setLength(0);
  }

  return (
    <div className="mx-auto grid w-full max-w-xl gap-2">
      <Conversation className="h-96">
        <ConversationContent busy={writing}>
          <Message>
            <MessageContent>Ask for the stock count plan and it is written out below.</MessageContent>
          </Message>
          {Array.from({ length: questions }, (_, index) => [
            <Message key={`q${index}`} from="user">
              <MessageContent>Plan the stock count.</MessageContent>
            </Message>,
            <Message key={`a${index}`} status={writing && index === questions - 1 ? 'streaming' : 'complete'}>
              <MessageContent>{index === questions - 1 ? reply.slice(0, length) : reply}</MessageContent>
            </Message>,
          ])}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <Button className="justify-self-center" variant="secondary" disabled={writing} focusableWhenDisabled onClick={ask}>
        Plan the stock count
      </Button>
    </div>
  );
}
