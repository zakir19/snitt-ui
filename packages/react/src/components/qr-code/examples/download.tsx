import { QRCode, QRCodeDownload } from '@snitt-ui/react/qr-code';

export default function QRCodeWithDownload() {
  return (
    <QRCode value="https://nordlund.example/pay/inv-1038" label="Pay invoice 1038">
      <p className="text-sm font-medium">Invoice 1038</p>
      <div className="flex flex-wrap justify-center gap-2">
        <QRCodeDownload filename="invoice-1038">PNG</QRCodeDownload>
        <QRCodeDownload filename="invoice-1038" format="svg">
          SVG
        </QRCodeDownload>
      </div>
    </QRCode>
  );
}
