import type { PieceMeta } from '../kit/meta.ts';
import { StrandlineFeed } from './strandline-feed.tsx';

export const meta: PieceMeta = {
  title: 'Strandline feed',
  summary: 'New posts wash in above a line of small shells that marks where you stopped reading, and the line stays until you pass it.',
  play: 'load',
  mood: 'quiet',
  tags: ['feed', 'unread', 'divider', 'list', 'updates'],
  height: 420,
};

const fresh = [
  { who: 'Noor Haddad', when: 'now', text: 'The blue shells are back in stock.' },
  { who: 'Jonas Ek', when: '8 min', text: 'Courier comes at three today.' },
  { who: 'Maja Lindqvist', when: '21 min', text: 'Fixed the zip on order 2041.' },
];

const seen = [
  { who: 'Aksel Berg', when: 'Yesterday', text: 'Window display is up.' },
  { who: 'Elin Sand', when: 'Monday', text: 'Stock count starts Friday.' },
];

export default function Demo() {
  return <StrandlineFeed fresh={fresh} seen={seen} style={{ alignSelf: 'start' }} />;
}
