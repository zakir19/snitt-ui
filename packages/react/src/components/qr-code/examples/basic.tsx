import { QRCode } from '@snitt-ui/react/qr-code';

export default function QRCodeBasic() {
  return (
    <QRCode value="https://nordlund.example/t/1042" label="Track order 1042">
      <p className="text-center text-sm break-all text-muted-foreground">nordlund.example/t/1042</p>
    </QRCode>
  );
}
