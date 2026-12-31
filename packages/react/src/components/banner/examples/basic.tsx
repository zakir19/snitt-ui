import { Banner, BannerClose, BannerContent } from '@snitt-ui/react/banner';
import { Button } from '@snitt-ui/react/button';
import { useState } from 'react';

export default function BannerBasic() {
  const [open, setOpen] = useState(true);
  return (
    <div className="w-full">
      {/* To remember the dismissal, save it in a cookie here and read it on the server for `defaultOpen`. */}
      <Banner open={open} onOpenChange={setOpen}>
        <BannerContent>
          <span>Winter prices start on Monday.</span>
          <a href="#prices" className="sn-focus font-medium underline underline-offset-4">
            See the new prices
          </a>
        </BannerContent>
        <BannerClose />
      </Banner>
      <div id="prices" className="grid gap-3 p-4 text-sm">
        <p className="text-muted-foreground">Orders for Nordlund &amp; Co. The page moves with the banner.</p>
        <Button variant="outline" size="sm" className="justify-self-start" disabled={open} focusableWhenDisabled onClick={() => setOpen(true)}>
          Show the banner again
        </Button>
      </div>
    </div>
  );
}
