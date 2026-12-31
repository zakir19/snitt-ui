import { useState } from 'react';
import { Conversation, ConversationContent, ConversationScrollButton } from '@snitt-ui/react/conversation';
import { Message, MessageContent } from '@snitt-ui/react/message';
import { PromptInput, PromptInputSubmit, PromptInputTextarea, PromptInputToolbar } from '@snitt-ui/react/prompt-input';

const start = [
  { id: 1, from: 'user' as const, text: 'Which orders are late?' },
  {
    id: 2,
    from: 'assistant' as const,
    text: 'Three orders are past their delivery date: 4798, 4802 and 4811. All three wait for the green rain jacket in size M.',
  },
  { id: 3, from: 'user' as const, text: 'When does it arrive?' },
  { id: 4, from: 'assistant' as const, text: 'The supplier confirmed forty jackets for Friday.' },
];

export default function ConversationBasic() {
  const [messages, setMessages] = useState(start);

  function send(text: string) {
    setMessages((all) => [
      ...all,
      { id: all.length + 1, from: 'user', text },
      { id: all.length + 2, from: 'assistant', text: 'I wrote that down and will tell you when it changes.' },
    ]);
  }

  return (
    <div className="mx-auto flex h-120 w-full max-w-xl flex-col gap-2">
      <Conversation className="flex-1 rounded-xl bg-background">
        <ConversationContent>
          {messages.map((message) => (
            <Message key={message.id} from={message.from}>
              <MessageContent>{message.text}</MessageContent>
            </Message>
          ))}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="px-4">
        <PromptInput onSubmit={({ text }) => send(text)}>
          <PromptInputTextarea placeholder="Ask about orders" />
          <PromptInputToolbar>
            <PromptInputSubmit />
          </PromptInputToolbar>
        </PromptInput>
      </div>
    </div>
  );
}
