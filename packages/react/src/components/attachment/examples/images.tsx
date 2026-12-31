import { AttachmentFile, AttachmentGroup } from '@snitt-ui/react/attachment';

// Two small drawings, so the example works without a server.
const picture = (sky: string, hill: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="${sky}"/><path d="M0 120 60 40l35 45 20-25 45 60Z" fill="${hill}"/></svg>`,
  )}`;

export default function AttachmentImages() {
  return (
    <AttachmentGroup>
      <AttachmentFile name="Fjäll jacket on the hill.jpg" mediaType="image/jpeg" url={picture('lightsteelblue', 'darkslategray')} onRemove={() => {}} />
      <AttachmentFile name="Winter boots.jpg" mediaType="image/jpeg" url={picture('wheat', 'sienna')} onRemove={() => {}} />
      <AttachmentFile name="Tent.jpg" mediaType="image/jpeg" state="uploading" progress={65} />
    </AttachmentGroup>
  );
}
