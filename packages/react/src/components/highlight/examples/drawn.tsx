import { Mark } from '@snitt-ui/react/highlight';

export default function HighlightDrawn() {
  return (
    <p className="max-w-sm text-sm leading-6">
      Orders placed before 14:00 <Mark draw>leave the warehouse the same day</Mark>. Everything else goes out the next
      working morning.
    </p>
  );
}
