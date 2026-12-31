import { Button } from '@snitt-ui/react/button';
import { Lightbox, LightboxContent, LightboxGallery, LightboxTrigger } from '@snitt-ui/react/lightbox';
import { useState } from 'react';

/** Stands in for a photo, so the example works without any files. */
function photo([sky, sun, far, near]: string[], width: number, height: number) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice"><rect width="1200" height="800" fill="${sky}"/><circle cx="760" cy="250" r="90" fill="${sun}"/><path d="M0 560 330 230 580 500 780 340 1200 640V800H0Z" fill="${far}"/><path d="M0 640 280 470 620 690 900 540 1200 700V800H0Z" fill="${near}"/></svg>`,
  )}`;
}

const photos = [
  { alt: 'Ridge at Kebnekaise in morning light', caption: 'Shell jacket, first test walk in April', width: 1200, height: 800, colors: ['lightsteelblue', 'lightyellow', 'slategray', 'darkslategray'] },
  { alt: 'Evening sky over the mountains', caption: 'Camp two, the evening before the summit', width: 800, height: 1000, colors: ['peachpuff', 'coral', 'rosybrown', 'saddlebrown'] },
  { alt: 'Green slopes above the lake', caption: 'Wool socks, drying after the river crossing', width: 1200, height: 800, colors: ['powderblue', 'white', 'darkseagreen', 'darkolivegreen'] },
  { alt: 'Snow on the north side', caption: 'Winter line photographed for the catalogue', width: 1200, height: 900, colors: ['gainsboro', 'white', 'lightslategray', 'dimgray'] },
];

export default function LightboxControlled() {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  return (
    <Lightbox open={open} onOpenChange={setOpen} index={index} onIndexChange={setIndex}>
      <div className="flex w-full max-w-sm flex-col items-start gap-3">
        <LightboxGallery className="grid-cols-4">
          {photos.map(({ colors, ...item }) => (
            <LightboxTrigger key={item.alt} src={photo(colors, item.width, item.height)} {...item} />
          ))}
        </LightboxGallery>
        <Button
          variant="outline"
          onClick={() => {
            setIndex(photos.length - 1);
            setOpen(true);
          }}
        >
          See the newest photo
        </Button>
        <p className="text-muted-foreground">Last looked at: photo {index + 1}.</p>
      </div>
      <LightboxContent />
    </Lightbox>
  );
}
