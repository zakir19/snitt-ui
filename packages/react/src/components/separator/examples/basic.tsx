import { Separator } from '@snitt-ui/react/separator';

export default function SeparatorBasic() {
  return (
    <div className="w-full max-w-sm text-sm">
      <p>Delivery within two days in Sweden.</p>
      <Separator className="my-3" />
      <div className="flex items-center gap-3">
        <a href="#returns" className="underline underline-offset-4">
          Returns
        </a>
        <Separator orientation="vertical" />
        <a href="#sizes" className="underline underline-offset-4">
          Size guide
        </a>
        <Separator orientation="vertical" />
        <a href="#care" className="underline underline-offset-4">
          Care
        </a>
      </div>
    </div>
  );
}
