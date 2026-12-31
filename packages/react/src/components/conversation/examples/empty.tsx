import { useState } from 'react';
import { Conversation, ConversationContent, ConversationEmpty } from '@snitt-ui/react/conversation';
import { Message, MessageContent } from '@snitt-ui/react/message';
import { Suggestion, Suggestions } from '@snitt-ui/react/suggestions';

export default function ConversationEmptyExample() {
  const [question, setQuestion] = useState<string>();

  return (
    <Conversation className="mx-auto h-72 max-w-xl">
      <ConversationContent>
        {question ? (
          <Message from="user">
            <MessageContent>{question}</MessageContent>
          </Message>
        ) : (
          <ConversationEmpty>
            <p>Ask about orders, stock or invoices.</p>
            <Suggestions className="justify-center">
              <Suggestion suggestion="Which orders are late?" onSelect={setQuestion} />
              <Suggestion suggestion="What should we reorder?" onSelect={setQuestion} />
              <Suggestion suggestion="Show unpaid invoices" onSelect={setQuestion} />
            </Suggestions>
          </ConversationEmpty>
        )}
      </ConversationContent>
    </Conversation>
  );
}
