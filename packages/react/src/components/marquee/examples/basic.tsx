import { Marquee, MarqueeItem } from '@snitt-ui/react/marquee';

const news = [
  'Free shipping over 800 kr',
  '60 days to send it back',
  'We mend what we sell',
  'New: Fjäll shell in moss green',
  'Shop open late on Thursdays',
];

export default function MarqueeBasic() {
  return (
    <Marquee aria-label="Shop news" className="max-w-md">
      {news.map((line) => (
        <MarqueeItem key={line}>{line}</MarqueeItem>
      ))}
    </Marquee>
  );
}
