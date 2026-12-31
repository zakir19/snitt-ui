import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Signature pad',
  category: 'forms',
  summary: 'Takes a signature, drawn with a pen, finger or mouse, or typed as a name.',
  aliases: ['Signature', 'E-signature', 'Signature canvas', 'Sign here'],
  anatomy: `<SignaturePad name="signature">
  <SignaturePadArea />
  <SignaturePadToolbar>
    <SignaturePadModes />
    <SignaturePadUndo />
    <SignaturePadClear />
  </SignaturePadToolbar>
</SignaturePad>`,
  parts: ['SignaturePad', 'SignaturePadArea', 'SignaturePadToolbar', 'SignaturePadModes', 'SignaturePadUndo', 'SignaturePadClear'],
  motion: 'Ink follows your pen. Undo unwrites the last stroke backwards, and clear wipes the line in the direction you wrote it.',
  examples: [
    { id: 'basic', title: 'Sign or type', description: 'Draw with a pen, finger or mouse. Choose Type to write the name instead.' },
    { id: 'form', title: 'In a form', description: 'The form gets an SVG document. Set `required` to insist on one.' },
    { id: 'export', title: 'Save as a picture', description: '`signatureToSvg` and `signatureToPng` turn the value into files.' },
    { id: 'states', title: 'States' },
  ],
  keyboard: [
    { keys: ['Control', 'Z'], does: 'Takes back the last stroke while focus is in the pad. Command Z on a Mac.' },
    { keys: ['ArrowRight'], does: 'On Draw and Type, switches between them.' },
  ],
  accessibility: {
    handled: [
      'Nobody has to draw: the Type choice takes the name from the keyboard.',
      'The drawing surface says whether it holds a signature.',
      'Removing a stroke and clearing are announced.',
    ],
    yours: ['Say next to it what signing means.', 'Keep the typed name legally equal to the drawn one.'],
  },
  usage: { avoid: ['Plain agreement, such as accepting terms. Use a Checkbox.'] },
  related: ['field', 'checkbox', 'file-upload'],
});
