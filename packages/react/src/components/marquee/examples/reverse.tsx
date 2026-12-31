import { Marquee, MarqueeItem } from '@snitt-ui/react/marquee';

const reviews = [
  { who: 'Maja', text: 'Dry after six hours of rain' },
  { who: 'Aksel', text: 'The pockets are where you want them' },
  { who: 'Noor', text: 'Mended in a week, looks new' },
];

export default function MarqueeReverse() {
  return (
    <Marquee aria-label="What customers say" reverse speed={60} className="max-w-md">
      {reviews.map((review) => (
        <MarqueeItem key={review.who}>
          <span>“{review.text}”</span>
          <span className="text-muted-foreground">{review.who}</span>
        </MarqueeItem>
      ))}
    </Marquee>
  );
}
