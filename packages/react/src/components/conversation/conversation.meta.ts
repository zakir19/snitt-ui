import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Conversation',
  category: 'ai',
  summary: 'A chat thread that follows new messages only while you are reading the newest one.',
  aliases: ['MessageList', 'MessageScroller', 'ChatContainer', 'Thread', 'StickToBottom', 'Chat'],
  status: 'preview',
  anatomy: `<Conversation className="h-96">
  <ConversationContent>
    {messages.map((message) => (
      <Message key={message.id} from={message.role}>…</Message>
    ))}
  </ConversationContent>
  <ConversationScrollButton />
</Conversation>`,
  parts: ['Conversation', 'ConversationContent', 'ConversationEmpty', 'ConversationScrollButton'],
  motion:
    'When you send, the thread lifts your question to the top and the reply fills in below. Scroll up and it lets go at once, and a button rises with the number of new messages.',
  examples: [
    { id: 'basic', title: 'Chat', description: 'A thread and a composer. Send a message and it moves to the top.' },
    { id: 'streaming', title: 'A reply being written', description: 'Scroll up while it writes. Nothing pulls you back.' },
    { id: 'history', title: 'Loading older messages', description: 'What is added above does not move what you are reading.' },
    { id: 'empty', title: 'Empty', description: 'Offer a way to start.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Focuses the thread, then the links and buttons in it.' },
    { keys: ['ArrowUp'], does: 'Scrolls up and stops following new messages.' },
    { keys: ['PageUp'], does: 'Scrolls up a page and stops following.' },
    { keys: ['Home'], does: 'Goes to the start of the thread.' },
    { keys: ['End'], does: 'Goes to the newest message and follows again.' },
  ],
  accessibility: {
    handled: [
      'The thread is a named log that stays quiet while words arrive. `Message` announces each reply once.',
      'The jump button says how many messages are new, and hands focus to the thread when it leaves.',
    ],
    yours: ['Give `Conversation` a height.', 'Keep the key of a message stable while it is being written.'],
  },
  usage: {
    use: ['Chat with an assistant or between people.'],
    avoid: ['Tens of thousands of messages at once. Load older ones with `onReachStart`, or use `VirtualList`.'],
  },
  related: ['message', 'prompt-input', 'suggestions', 'scroll-area'],
});
