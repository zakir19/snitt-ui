import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Attachment',
  category: 'ai',
  summary: 'File and picture tiles with upload progress, errors, retry, remove and preview.',
  aliases: ['FileTile', 'FileChip', 'Attachments', 'UploadItem', 'Thumbnail'],
  status: 'preview',
  anatomy: `<AttachmentGroup>
  <AttachmentFile name="invoice.pdf" size={84000} mediaType="application/pdf" onRemove={remove} />
</AttachmentGroup>`,
  parts: [
    'AttachmentGroup',
    'AttachmentFile',
    'Attachment',
    'AttachmentMedia',
    'AttachmentContent',
    'AttachmentTitle',
    'AttachmentDescription',
    'AttachmentActions',
    'AttachmentAction',
    'AttachmentPreview',
  ],
  motion: 'A new file grows into the row and the bar fills as it uploads. Remove one and the rest close the gap.',
  examples: [
    { id: 'files', title: 'Files', description: 'Remove them one at a time.' },
    { id: 'upload', title: 'Uploading', description: 'Progress while it is sent, and a way to try again when it fails.' },
    { id: 'images', title: 'Pictures', description: 'Pictures are square tiles. Press one to see all of it.' },
    { id: 'parts', title: 'Your own layout', description: 'Put the parts together when the ready made tile is not enough.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves through the preview, retry and remove buttons.' },
    { keys: ['Enter'], does: 'Activates the button. After removing, focus moves to the next file.' },
    { keys: ['Escape'], does: 'Closes the picture preview.' },
  ],
  accessibility: {
    handled: [
      'Every button names its file.',
      'The progress bar has a name and a value, and the end of an upload or a failure is announced.',
      'Focus moves to the neighbouring file when one is removed.',
    ],
    yours: ['Say in `error` how to fix it, such as the size limit.'],
  },
  usage: { use: ['Files in a message or in a composer.'], avoid: ['A page whose main job is uploading. Use `FileUpload`.'] },
  related: ['prompt-input', 'message', 'file-upload'],
});
