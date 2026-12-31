import { Banner, BannerContent } from '@snitt-ui/react/banner';

const TONES = [
  ['neutral', 'You are viewing a draft of the shop.'],
  ['info', 'Deliveries take an extra day this week.'],
  ['success', 'Your store is live.'],
  ['warning', 'Your trial ends in 3 days.'],
  ['destructive', 'Card payments are down. We are working on it.'],
] as const;

export default function BannerTones() {
  return (
    <div className="grid w-full gap-2">
      {TONES.map(([tone, text]) => (
        <Banner key={tone} tone={tone} aria-label={`Announcement, ${tone}`}>
          <BannerContent>{text}</BannerContent>
        </Banner>
      ))}
    </div>
  );
}
