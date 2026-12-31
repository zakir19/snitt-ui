import { ScrollProgress } from '@snitt-ui/react/scroll-progress';

const terms = [
  'You can return anything within 60 days, as long as it has not been worn outside.',
  'We pay the return postage for orders inside Sweden. From other countries it costs 79 kr, taken from the refund.',
  'Refunds go back the way you paid, usually within five working days of the parcel reaching us.',
  'Sale items can be exchanged for another size but not refunded.',
  'If something breaks within three years, send it to us. We repair it or replace it.',
  'Gift cards do not expire and cannot be exchanged for money.',
  'Orders placed before 14:00 leave our warehouse in Borås the same day.',
];

export default function ScrollProgressSingle() {
  return (
    <div className="w-full max-w-md overflow-hidden rounded-xl bg-card text-card-foreground">
      <ScrollProgress target="return-terms" className="px-4 pt-3" />
      <div tabIndex={0} role="region" aria-label="Return terms" className="sn-focus-inset h-48 overflow-y-auto px-4 py-3">
        <ol id="return-terms" className="list-decimal space-y-3 ps-5 text-sm leading-6">
          {terms.map((term) => (
            <li key={term}>{term}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}
