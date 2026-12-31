import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';
import { QRCode } from '@snitt-ui/react/qr-code';
import { useState } from 'react';

export default function QRCodeLive() {
  const [link, setLink] = useState('https://nordlund.example/jackets');

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-4">
      <Field className="w-full">
        <FieldLabel>Link on the price tag</FieldLabel>
        <Input value={link} onValueChange={setLink} />
      </Field>
      <QRCode value={link} />
    </div>
  );
}
