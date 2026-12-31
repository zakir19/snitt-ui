import { Lightbox, LightboxContent, LightboxTrigger } from '@snitt-ui/react/lightbox';

/** Stands in for a photo, so the example works without any files. */
function photo([sky, sun, far, near]: string[], width: number, height: number) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice"><rect width="1200" height="800" fill="${sky}"/><circle cx="760" cy="250" r="90" fill="${sun}"/><path d="M0 560 330 230 580 500 780 340 1200 640V800H0Z" fill="${far}"/><path d="M0 640 280 470 620 690 900 540 1200 700V800H0Z" fill="${near}"/></svg>`,
  )}`;
}

export default function LightboxSingle() {
  return (
    <Lightbox>
      <LightboxTrigger
        src={photo(['lightsteelblue', 'lightyellow', 'slategray', 'darkslategray'], 1200, 800)}
        alt="The shell jacket on a ridge, mountains behind"
        caption="Order 1042: the photo Maja sent with her review"
        width={1200}
        height={800}
        className="aspect-[3/2] w-56 rounded-xl"
      />
      <LightboxContent />
    </Lightbox>
  );
}
