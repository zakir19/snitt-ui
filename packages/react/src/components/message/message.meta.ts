import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Message',
  category: 'ai',
  summary: 'One message in a chat, with its states, actions, versions and editing.',
  aliases: ['Chat bubble', 'Bubble', 'ChatMessage', 'MessageBranch', 'Branch picker'],
  status: 'preview',
  anatomy: `<Message from="assistant">
  <MessageContent>Order 4821 left the warehouse this morning.</MessageContent>
  <MessageActions>
    <MessageAction label="Good answer"><ThumbsUpIcon /></MessageAction>
  </MessageActions>
</Message>`,
  parts: ['Message', 'MessageContent', 'MessageAvatar', 'MessageGroup', 'MessageActions', 'MessageAction', 'MessageBranch', 'MessageEditor'],
  motion:
    'What you send rises from below and a reply fades in. Bubbles from one person are cut together as they arrive, and another version slides in from the side you pressed.',
  examples: [
    { id: 'basic', title: 'Question and answer', description: 'Your message sits in a bubble, the reply is plain text with its actions.' },
    { id: 'group', title: 'Between people', description: 'Messages in a row from one writer are one block with a cut between them.' },
    { id: 'states', title: 'Sending, failed and stopped', description: 'A message that did not go through says so and can be sent again.' },
    { id: 'edit', title: 'Edit and versions', description: 'Change a question, then step between the answers.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves through the actions under each message, which show when focused.' },
    { keys: ['Enter'], does: 'In the editor, sends the new text. On touch keyboards it starts a new line.' },
    { keys: ['Shift', 'Enter'], does: 'In the editor, starts a new line.' },
    { keys: ['Escape'], does: 'Leaves the editor without changing anything.' },
  ],
  accessibility: {
    handled: [
      'Each message is an article named after its writer.',
      'A reply is announced once, when it is complete, not word by word.',
      'Actions can be reached by keyboard even while they are not shown, and are always shown on touch screens.',
    ],
    yours: ['Give `MessageAction` a `label` that says what it does.', 'Pass `name` when several people take part.'],
  },
  usage: {
    use: ['Chats with an assistant or between people.'],
    avoid: ['A feed of events. Use `Timeline`.'],
  },
  related: ['conversation', 'markdown', 'prompt-input', 'attachment', 'copy-button'],
});
