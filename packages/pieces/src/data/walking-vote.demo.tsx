import type { PieceMeta } from '../kit/meta.ts';
import { WalkingVote } from './walking-vote.tsx';

export const meta: PieceMeta = {
  title: 'Walking vote',
  summary: 'Voting walks your dot across the room to that answer, where the crowd shuffles to make space and the count goes up when you arrive.',
  play: 'click',
  mood: 'loud',
  tags: ['poll', 'vote', 'survey', 'people', 'results'],
  height: 460,
};

const options = [
  { label: 'Abisko', votes: 7 },
  { label: 'Gotland', votes: 4 },
  { label: 'Kayaks', votes: 5 },
];

export default function Demo() {
  return <WalkingVote question="Where should the staff trip go?" options={options} />;
}
