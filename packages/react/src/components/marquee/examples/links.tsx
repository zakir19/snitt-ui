import { Marquee, MarqueeItem } from '@snitt-ui/react/marquee';

const stockists = ['Abisko', 'Borås', 'Göteborg', 'Kiruna', 'Malmö', 'Östersund', 'Umeå'];

export default function MarqueeLinks() {
  return (
    <Marquee aria-label="Stockists" className="max-w-md">
      {stockists.map((town) => (
        <MarqueeItem key={town} className="px-0 py-0">
          <a href={`#stockist-${town.toLowerCase()}`} className="sn-focus-inset rounded-[inherit] px-4 py-2 hover:underline">
            {town}
          </a>
        </MarqueeItem>
      ))}
    </Marquee>
  );
}
