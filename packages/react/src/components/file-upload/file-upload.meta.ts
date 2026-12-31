import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'File upload',
  category: 'forms',
  summary: 'Takes files by dropping, pasting or browsing, checks them and uploads them with progress.',
  aliases: ['Dropzone', 'Uploader', 'FileInput', 'Upload'],
  anatomy: `<FileUpload multiple upload={send}>
  <FileUploadDropzone>
    <FileUploadTrigger />
  </FileUploadDropzone>
  <FileUploadRejections />
  <FileUploadList>
    {(entry) => (
      <FileUploadItem key={entry.id} entry={entry}>
        <FileUploadPreview />
        <FileUploadName />
        <FileUploadRetry />
        <FileUploadRemove />
        <FileUploadProgress />
      </FileUploadItem>
    )}
  </FileUploadList>
</FileUpload>`,
  parts: [
    'FileUploader',
    'FileUpload',
    'FileUploadDropzone',
    'FileUploadTrigger',
    'FileUploadList',
    'FileUploadItem',
    'FileUploadPreview',
    'FileUploadName',
    'FileUploadProgress',
    'FileUploadRetry',
    'FileUploadRemove',
    'FileUploadRejections',
  ],
  motion: 'Drag files over and the slit opens, and so does the place where they will land. Let go and they travel into it. When one arrives, a tick draws and its bar closes.',
  examples: [
    { id: 'basic', title: 'Upload with progress', description: 'Give `upload` a function and it reports progress and stops when you abort it.' },
    { id: 'controlled', title: 'Files from elsewhere', description: 'Own the list with `value` and add files your app made.' },
    { id: 'form', title: 'With a form', description: 'Without `upload` the files go with the form, under the field’s name.' },
    { id: 'limits', title: 'Limits', description: 'A refused file is named, with the reason.' },
    { id: 'button', title: 'Only a button', description: 'Compose the parts when there is no room for a drop area.' },
    { id: 'disabled', title: 'Disabled' },
  ],
  keyboard: [
    { keys: ['Enter'], does: 'On the browse button, opens the file chooser.' },
    { keys: ['Control', 'V'], does: 'With focus inside, adds the files on the clipboard.' },
  ],
  accessibility: {
    handled: [
      'A real file input sits behind a button, so dropping is never the only way.',
      'Added, removed, uploaded and refused files are announced, with names.',
      'Each upload has a progress bar with the file’s name.',
      'Removing a file moves focus to the next one, or to the browse button.',
    ],
    yours: ['Name the group with `aria-label` when more than one upload is on the page.'],
  },
  usage: {
    use: ['Attaching pictures or documents to something.'],
    avoid: ['Importing data that needs a preview and column mapping. Give that its own page.'],
  },
  related: ['progress', 'attachment', 'button'],
});
