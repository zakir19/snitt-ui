import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Editable',
  category: 'forms',
  summary: 'Text that turns into a field where it stands, for renaming and small corrections.',
  aliases: ['InlineEdit', 'EditInPlace', 'ClickToEdit'],
  anatomy: `<Editable label="product name">
  <EditableArea>
    <EditablePreview />
    <EditableInput />
  </EditableArea>
  <EditableTrigger />
  <EditableActions>
    <EditableSubmit />
    <EditableCancel />
  </EditableActions>
  <EditableError />
</Editable>`,
  parts: [
    'Editable',
    'EditableArea',
    'EditablePreview',
    'EditableInput',
    'EditableTextarea',
    'EditableTrigger',
    'EditableActions',
    'EditableSubmit',
    'EditableCancel',
    'EditableError',
  ],
  motion: 'Edit and a box is drawn around the text, which does not move. Save and cancel come out of its end, and a tick draws where the pencil was.',
  examples: [
    { id: 'basic', title: 'Rename something' },
    { id: 'saving', title: 'Saving to a server', description: 'Return a promise from `onSave`. While it runs the field waits, and a rejection is shown.' },
    { id: 'heading', title: 'A title', description: 'The text and the field take whatever type you give it.' },
    { id: 'textarea', title: 'Several lines', description: 'Enter adds a line. Control or Command with Enter saves.' },
    { id: 'form', title: 'Rules and forms', description: '`required`, `type` and `maxLength` on the input are checked before saving.' },
    { id: 'disabled', title: 'Disabled and read only' },
  ],
  keyboard: [
    { keys: ['Enter'], does: 'On the pencil, starts editing. In the field, saves.' },
    { keys: ['Control', 'Enter'], does: 'Saves a field of several lines. Command works too.' },
    { keys: ['Escape'], does: 'Puts the saved text back.' },
    { keys: ['Tab'], does: 'Moves to save and cancel. Leaving them saves.' },
  ],
  accessibility: {
    handled: [
      'A visible button starts editing, so nothing depends on finding that the text can be clicked.',
      'Focus moves into the field and back to the pencil.',
      'Saving, saved and errors are announced, and an error is tied to the field.',
      'Enter and Escape are ignored while someone composes text.',
    ],
    yours: ['Say what is being edited with `label` or a `FieldLabel`.'],
  },
  usage: {
    use: ['One value that is read far more often than it is changed: a name, a title, a note.'],
    avoid: ['Several values that are saved together. Use a form.'],
  },
  related: ['input', 'textarea', 'field'],
});
