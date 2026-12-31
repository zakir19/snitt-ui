import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Artifact',
  category: 'ai',
  summary: 'The panel beside a chat for a document, a page or code, with versions, preview, copy and download.',
  aliases: ['Canvas', 'SidePanel', 'ArtifactPanel', 'WebPreview'],
  status: 'preview',
  anatomy: `<ArtifactLayout open={open} onOpenChange={setOpen} panel={<Artifact title="Letter" content={text} />}>
  <Chat />
</ArtifactLayout>`,
  parts: ['ArtifactLayout', 'Artifact', 'ArtifactFrame'],
  motion:
    'The window parts along a cut: the panel comes in from the side and the chat moves over once. Drag the gap to size it. Stepping between versions slides the page the way you went.',
  examples: [
    {
      id: 'basic',
      title: 'A generated page',
      description:
        'HTML shows in a sandboxed frame: its own origin, no scripts, no network, no forms. Treat everything a model writes as untrusted.',
    },
    { id: 'chat', title: 'Beside a chat', description: 'On a narrow screen the panel takes the whole screen.' },
    {
      id: 'streaming',
      title: 'While it is written',
      description: 'The source shows and follows the newest line. The preview comes when it is done.',
    },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves through the header, the content and the resize handle.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'On the handle, sizes the panel. Home and End go to the limits.' },
    { keys: ['Escape'], does: 'Closes the panel and returns focus to what opened it.' },
  ],
  accessibility: {
    handled: [
      'Focus moves into the panel when it opens and back when it closes.',
      'The resize handle is a separator with a value, and works with arrow keys.',
      'On a phone the panel is a modal dialog named by the title.',
    ],
    yours: [
      'Only set `allowScripts` for content you would let send itself elsewhere. A sandbox cannot stop a script from leaving the frame’s own address.',
      'A `preview` of your own shows model output in your page: do not render raw HTML in it.',
    ],
  },
  usage: {
    use: ['An agent makes something people read, keep or change, beside the conversation.'],
    avoid: ['A few lines of code inside a reply. Use Code block.'],
  },
  related: ['code-block', 'diff-view', 'markdown', 'resizable'],
});
