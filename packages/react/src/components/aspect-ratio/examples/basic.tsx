import { AspectRatio } from '@snitt-ui/react/aspect-ratio';

export default function AspectRatioBasic() {
  return (
    <AspectRatio ratio={16 / 9} className="max-w-sm">
      <div className="grid place-items-center rounded-lg bg-block text-sm text-secondary-foreground">16 by 9</div>
    </AspectRatio>
  );
}
