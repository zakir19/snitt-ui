import { QRCode, type QRCodeShape } from '@snitt-ui/react/qr-code';

const styles: { shape: QRCodeShape; name: string; color?: string }[] = [
  { shape: 'square', name: 'Square' },
  { shape: 'rounded', name: 'Rounded', color: 'oklch(0.38 0.09 155)' },
  { shape: 'dots', name: 'Dots', color: 'oklch(0.36 0.1 260)' },
];

export default function QRCodeShapes() {
  return (
    <ul className="flex flex-wrap justify-center gap-4">
      {styles.map(({ shape, name, color }) => (
        <li key={shape}>
          <QRCode value="https://nordlund.example/care" label={`Care guide, ${name.toLowerCase()} code`} shape={shape} color={color} size={144}>
            <span className="text-sm text-muted-foreground">{name}</span>
          </QRCode>
        </li>
      ))}
    </ul>
  );
}
