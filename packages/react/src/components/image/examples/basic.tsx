import { Image } from '@snitt-ui/react/image';

const scene =
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="480" viewBox="0 0 640 480"><rect width="640" height="480" fill="lightsteelblue"/><circle cx="470" cy="130" r="55" fill="lightyellow"/><path d="M0 360 190 150 330 300 430 210 640 390V480H0Z" fill="slategray"/><path d="M0 390 160 290 330 420 480 350 640 430V480H0Z" fill="darkslategray"/></svg>`,
  )}`;

export default function ImageBasic() {
  return <Image src={scene} alt="Mountains under a low sun" width={640} height={480} className="w-full max-w-sm" />;
}
