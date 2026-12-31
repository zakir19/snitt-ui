import { Banner, BannerClose, BannerContent } from '@snitt-ui/react/banner';
import { Button } from '@snitt-ui/react/button';

export default function BannerSection() {
  return (
    <div className="grid w-full max-w-md gap-3 rounded-xl bg-card p-4 text-sm text-card-foreground">
      <Banner tone="info" className="rounded-lg">
        <BannerContent className="sm:justify-start">
          <span>Invoices can now be sent by email.</span>
          <Button variant="link" size="sm" className="h-auto px-0 text-inherit underline">
            Turn it on
          </Button>
        </BannerContent>
        <BannerClose />
      </Banner>
      <p>Invoices</p>
    </div>
  );
}
