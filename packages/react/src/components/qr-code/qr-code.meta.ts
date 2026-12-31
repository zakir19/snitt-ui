import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'QR code',
  category: 'data',
  summary: 'A link or a text as a code that a phone camera opens, ready to show or download.',
  aliases: ['QRCode', 'QR', 'Barcode', 'ScanCode'],
  anatomy: `<QRCode value="https://nordlund.example/t/1042" label="Track order 1042">
  <QRCodeDownload />
</QRCode>`,
  parts: ['QRCode', 'QRCodeDownload'],
  motion:
    'Pick another value and the new code cuts in from the top behind a thin gap. While you type it simply changes. Download, and the arrow makes way for a tick.',
  examples: [
    { id: 'basic', title: 'A link', description: 'With the address written out for people who cannot scan it.' },
    { id: 'switch', title: 'One code, several links', description: 'The new code cuts in over the old one.' },
    { id: 'live', title: 'As you type', description: 'The code follows the value.' },
    { id: 'download', title: 'Download', description: 'PNG for documents and chat, SVG for print.' },
    { id: 'logo', title: 'A logo in the middle', description: 'The squares under it are left out and error correction goes up.' },
    { id: 'shapes', title: 'Shapes and colour', description: 'A colour a camera cannot read is swapped for black.' },
  ],
  keyboard: [{ keys: ['Enter', 'Space'], does: 'On a download button, saves the file.' }],
  accessibility: {
    handled: [
      'The code is one picture with a name.',
      'Colours are measured, so a code that cannot be scanned is never shown.',
      'It stays black on white in dark mode and in contrast themes.',
    ],
    yours: [
      'Give the same link or text in writing beside it. A code alone shuts out people who cannot scan.',
      'Set `label` when the value is long or private, such as a wifi password.',
    ],
  },
  usage: {
    use: ['Moving something from a screen or paper to a phone.'],
    avoid: ['A link people will read on the phone they are holding. Show a link.'],
  },
  related: ['copy-button', 'link', 'card'],
});
