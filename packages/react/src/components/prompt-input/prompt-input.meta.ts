import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Prompt input',
  category: 'ai',
  summary: 'The message box of a chat, with files, commands, mentions and a send button that turns into stop.',
  aliases: ['Composer', 'ChatInput', 'PromptBox', 'Sender', 'ChatPrompt'],
  status: 'preview',
  anatomy: `<PromptInput onSubmit={send} onStop={stop} status={status}>
  <PromptInputAttachments />
  <PromptInputTextarea placeholder="Ask anything" />
  <PromptInputToolbar>
    <PromptInputTools>
      <PromptInputAttachButton />
    </PromptInputTools>
    <PromptInputSubmit />
  </PromptInputToolbar>
</PromptInput>`,
  parts: [
    'PromptInput',
    'PromptInputAttachments',
    'PromptInputTextarea',
    'PromptInputToolbar',
    'PromptInputTools',
    'PromptInputAttachButton',
    'PromptInputSubmit',
  ],
  motion: 'The send button comes loose once there is something to send, and becomes stop while the reply runs. Dragged files open a landing place.',
  examples: [
    { id: 'basic', title: 'Message box', description: 'Send, then stop while the reply runs.' },
    { id: 'files', title: 'With files', description: 'Attach with the button, paste or drop.' },
    { id: 'menus', title: 'Commands and mentions', description: 'Type `/` or `@`.' },
    { id: 'queue', title: 'Queueing and a failed send', description: 'Write ahead while a reply runs. A message that fails comes back.' },
  ],
  keyboard: [
    { keys: ['Enter'], does: 'Sends. In an open menu, chooses the item. On touch keyboards it starts a new line.' },
    { keys: ['Shift', 'Enter'], does: 'Starts a new line.' },
    { keys: ['ArrowUp'], does: 'In an open menu, moves up.' },
    { keys: ['ArrowDown'], does: 'In an open menu, moves down.' },
    { keys: ['Tab'], does: 'In an open menu, chooses the item. Otherwise moves to the toolbar.' },
    { keys: ['Escape'], does: 'Closes the menu.' },
  ],
  accessibility: {
    handled: [
      'Enter and Escape are left alone while text is being composed for Japanese, Chinese or Korean.',
      'The box is never disabled while a reply runs, and focus stays on the button after sending.',
      'Turned away files and failed sends are said out loud and written out.',
    ],
    yours: ['Keep the draft with `value` if it should survive leaving the page.'],
  },
  usage: { use: ['Writing to an assistant or a person.'], avoid: ['A comment on a form. Use `Textarea`.'] },
  related: ['conversation', 'attachment', 'suggestions', 'voice-input', 'model-picker'],
});
