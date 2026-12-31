import { Button } from '@snitt-ui/react/button';
import { Image } from '@snitt-ui/react/image';
import { useState } from 'react';

const scene =
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" fill="lightsteelblue"/><circle cx="470" cy="130" r="55" fill="lightyellow"/><path d="M0 360 190 150 330 300 430 210 640 390V480H0Z" fill="slategray"/><path d="M0 390 160 290 330 420 480 350 640 430V480H0Z" fill="darkslategray"/></svg>`,
  )}`;

const small = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="3"><rect width="4" height="3" fill="lightsteelblue"/><rect y="2" width="4" height="1" fill="darkslategray"/></svg>',
)}`;

export default function ImageLoading() {
  const [src, setSrc] = useState<string>();
  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      {src ? (
        <Image key={src} src={src} placeholder={small} alt="Mountains under a low sun" ratio={4 / 3} />
      ) : (
        <Image src={small} alt="A blurred preview" ratio={4 / 3} imageClassName="scale-110 blur-lg" />
      )}
      <Button variant="outline" size="sm" onClick={() => setSrc(src ? undefined : scene)}>
        {src ? 'Show the preview' : 'Load the photo'}
      </Button>
    </div>
  );
}
