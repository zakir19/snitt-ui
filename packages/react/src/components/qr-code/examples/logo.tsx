import { QRCode, QRCodeDownload } from '@snitt/react/qr-code';
import { MountainIcon } from 'lucide-react';

export default function QRCodeWithLogo() {
  return (
    <QRCode
      value="https://nordlund.example/members/join"
      label="Join the Nordlund members club"
      logo={<MountainIcon />}
      size={208}
    >
      <QRCodeDownload filename="members-club">Download poster code</QRCodeDownload>
    </QRCode>
  );
}
