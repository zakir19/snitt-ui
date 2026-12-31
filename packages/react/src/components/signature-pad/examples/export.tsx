import { Button } from '@snitt-ui/react/button';
import {
  SignaturePad,
  SignaturePadArea,
  SignaturePadClear,
  SignaturePadToolbar,
  SignaturePadUndo,
  signatureToPng,
  signatureToSvg,
  type Signature,
} from '@snitt-ui/react/signature-pad';
import { useState } from 'react';

function save(blob: Blob, name: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
}

export default function Export() {
  const [signature, setSignature] = useState<Signature | null>(null);

  return (
    <SignaturePad aria-label="Signature of Noor Haddad" className="max-w-md" value={signature} onValueChange={setSignature}>
      <SignaturePadArea />
      <SignaturePadToolbar className="justify-start">
        <Button
          variant="outline"
          size="sm"
          disabled={!signature}
          onClick={() => signature && save(new Blob([signatureToSvg(signature)], { type: 'image/svg+xml' }), 'signature.svg')}
        >
          Save SVG
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!signature}
          onClick={async () => signature && save(await signatureToPng(signature), 'signature.png')}
        >
          Save PNG
        </Button>
        <SignaturePadUndo className="ms-auto" />
        <SignaturePadClear />
      </SignaturePadToolbar>
    </SignaturePad>
  );
}
