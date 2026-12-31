import { RelativeTime } from '@snitt-ui/react/relative-time';
import { useState } from 'react';

export default function LastSaved() {
  const [saved] = useState('2026-06-10T09:12:00Z');
  return (
    <p className="text-sm">
      Order 1042 was updated <RelativeTime date={saved} /> by Maja Lindqvist.
    </p>
  );
}
