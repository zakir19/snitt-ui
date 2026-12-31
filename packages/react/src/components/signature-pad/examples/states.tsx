import { SignaturePad, SignaturePadArea, SignaturePadClear, SignaturePadToolbar, SignaturePadUndo, type Signature } from '@snitt-ui/react/signature-pad';

const signed: Signature = {
  kind: 'drawn',
  width: 320,
  height: 112,
  strokes: [
    [[50, 70, 2], [62, 38, 3], [70, 24, 3], [74, 46, 2.5], [76, 72, 2.5], [88, 52, 2], [100, 36, 2.5], [104, 60, 3], [112, 70, 2.5], [130, 56, 2], [142, 52, 2], [138, 68, 2.5], [152, 66, 2.5], [168, 50, 2], [176, 68, 3], [190, 64, 2.5], [212, 54, 2], [250, 58, 1.5]],
    [[60, 88, 2], [96, 84, 3], [140, 82, 3], [190, 80, 2.5], [236, 76, 1.5]],
  ],
};

export default function States() {
  return (
    <div className="grid w-full max-w-md gap-5">
      <SignaturePad aria-label="Signed earlier by Jonas Ek" defaultValue={signed}>
        <SignaturePadArea className="h-28" />
        <SignaturePadToolbar>
          <SignaturePadUndo />
          <SignaturePadClear />
        </SignaturePadToolbar>
      </SignaturePad>
      <SignaturePad aria-label="Signed by Maja Lindqvist" readOnly defaultValue={signed}>
        <SignaturePadArea className="h-28" />
      </SignaturePad>
      <SignaturePad aria-label="Typed by Aksel Berg" readOnly defaultValue={{ kind: 'typed', text: 'Aksel Berg', width: 320, height: 112 }}>
        <SignaturePadArea className="h-28" />
      </SignaturePad>
      <SignaturePad aria-label="Signature, not open yet" disabled>
        <SignaturePadArea className="h-28" />
      </SignaturePad>
    </div>
  );
}
