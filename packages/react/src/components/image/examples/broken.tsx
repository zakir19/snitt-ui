import { Image } from '@snitt-ui/react/image';

export default function ImageBroken() {
  return (
    <div className="flex w-full max-w-sm gap-3">
      <Image src="data:image/png;base64,broken" alt="Green shell jacket" ratio={1} />
      <Image
        src="data:image/png;base64,broken"
        alt="Wool socks"
        ratio={1}
        fallback={<span className="px-2 text-center text-sm">No photo yet</span>}
      />
    </div>
  );
}
