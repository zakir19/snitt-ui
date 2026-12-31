import type { PieceMeta } from '../kit/meta.ts';
import { UnbuttonCompare } from './unbutton-compare.tsx';

export const meta: PieceMeta = {
  title: 'Unbutton compare',
  summary: 'The old picture closes over the new one like a shirt front, and each button you undo lets one more stretch of cloth fall open.',
  play: 'click',
  mood: 'quiet',
  tags: ['compare', 'before after', 'image', 'buttons', 'textile'],
  height: 440,
  film: ['click:Button 1', 'wait:900', 'click:Button 2', 'wait:900', 'click:Button 3', 'wait:900', 'click:Button 4'],
};

/** The same shop front, shut for years and then opened again. */
function Shop({ open }: { open?: boolean }) {
  const wall = open ? '#c4512f' : '#9a978f';
  return (
    <svg viewBox="0 0 320 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label={open ? 'The shop today, painted red with lit windows' : 'The shop before, grey and boarded up'}>
      <path fill={open ? '#9fd0ea' : '#c9c8c3'} d="M0 0h320v400H0z" />
      <path fill={wall} d="M14 74 160 20l146 54v290H14z" />
      <path fill="none" stroke={open ? '#f6efe0' : '#77746d'} strokeWidth="9" d="M10 78 160 22l150 56" />
      <circle cx="160" cy="72" r="17" fill={open ? '#ffd56b' : '#5d5b56'} stroke={open ? '#f6efe0' : '#77746d'} strokeWidth="6" />
      <path fill={open ? '#1f4d46' : '#6d6a63'} d="M30 102h260v36H30z" />
      <text x="160" y="128" textAnchor="middle" fontSize="23" fontWeight="700" fill={open ? '#f6efe0' : '#b5b2aa'}>NORDLUND &amp; CO</text>
      {[34, 200].map((x) => (
        <g key={x}>
          <path fill={open ? '#ffdf8e' : '#55534e'} d={`M${x} 190h86v130h-86z`} />
          {open ? (
            <path fill={x < 100 ? '#245b9e' : '#2f7d4f'} d={`M${x + 28} 232l15-9 15 9 17 16-9 11-7-6v53h-32v-53l-7 6-9-11z`} />
          ) : (
            <path stroke="#a89270" strokeWidth="15" d={`M${x - 3} 214l92 30M${x - 3} 284l92-22`} />
          )}
          <path fill="none" stroke={open ? '#f6efe0' : '#85827a'} strokeWidth="7" d={`M${x} 190h86v130h-86zM${x + 43} 190v${open ? 24 : 130}`} />
        </g>
      ))}
      <path fill={open ? '#1f4d46' : '#56544e'} d="M132 196h56v168h-56z" />
      <path fill={open ? '#ffdf8e' : '#47453f'} d="M141 207h38v62h-38z" />
      <circle cx="178" cy="292" r="5" fill={open ? '#ffd56b' : '#8b887f'} />
      <path fill={open ? '#6f665c' : '#7d7a73'} d="M0 362h320v38H0z" />
      {open && <path fill="#2f7d4f" d="M22 362c0-34 40-34 40 0zM258 362c0-34 40-34 40 0z" />}
    </svg>
  );
}

export default function Demo() {
  return <UnbuttonCompare before={<Shop />} after={<Shop open />} beforeLabel="2019" afterLabel="Today" />;
}
