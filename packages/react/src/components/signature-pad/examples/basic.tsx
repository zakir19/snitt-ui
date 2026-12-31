import { SignaturePad, SignaturePadArea, SignaturePadClear, SignaturePadModes, SignaturePadToolbar, SignaturePadUndo } from '@snitt-ui/react/signature-pad';

export default function Basic() {
  return (
    <SignaturePad aria-label="Signature for delivery" className="max-w-md">
      <SignaturePadArea />
      <SignaturePadToolbar>
        <SignaturePadModes />
        <SignaturePadUndo />
        <SignaturePadClear />
      </SignaturePadToolbar>
    </SignaturePad>
  );
}
