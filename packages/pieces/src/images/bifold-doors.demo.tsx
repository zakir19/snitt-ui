import type { PieceMeta } from '../kit/meta.ts';
import { BifoldDoors } from './bifold-doors.tsx';

export const meta: PieceMeta = {
  title: 'Bifold doors',
  summary: 'The old picture is painted on folding doors, and dragging the knob folds them into a stack against the frame with the new one behind.',
  play: 'drag',
  mood: 'quiet',
  tags: ['compare', 'before after', 'image', 'door', 'drag'],
  height: 360,
  film: ['drag:-200,0'],
};

/** One view over the lake, in November and in June. */
function View({ summer }: { summer?: boolean }) {
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label={summer ? 'The lake in June' : 'The lake in November'}>
      <path fill={summer ? '#8fcdf0' : '#b9bcc2'} d="M0 0h400v300H0z" />
      <circle cx="304" cy="62" r="30" fill={summer ? '#ffd34d' : '#dddee0'} />
      <path fill={summer ? '#6c8fb0' : '#84878f'} d="M0 172 90 70l60 70 62-86 100 118z" />
      <path fill={summer ? '#fff' : '#eceef0'} d="M90 70l-26 30 17-4 10 12 12-13 12 9zM212 54l-23 32 14-5 9 12 13-12 16 6z" />
      <path fill={summer ? '#2f7d52' : '#575c56'} d="M0 168c80-30 150 16 230-6s120-14 170 0v40H0z" />
      <path fill={summer ? '#2b7fb8' : '#6f767f'} d="M0 194h400v106H0z" />
      <path stroke={summer ? '#bfe6f7' : '#a9afb6'} strokeWidth="3" d="M40 226h60M210 214h80M300 248h56M130 262h44" />
      <path fill={summer ? '#e0512f' : '#4a4440'} d="M150 232h74l-12 16h-50z" />
      {summer && <path fill="#fff" d="M188 176v52h-36z" />}
      <path fill={summer ? '#1f5c3a' : '#3c403c'} d="M0 300v-66l20-48 20 48-8 2 20 42v22zM340 300l26-92 26 92z" />
    </svg>
  );
}

export default function Demo() {
  return <BifoldDoors before={<View />} after={<View summer />} label="Fold open the doors to see June" defaultOpen={18} />;
}
