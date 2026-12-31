import type { PieceMeta } from '../kit/meta.ts';
import { StringTie } from './string-tie.tsx';

export const meta: PieceMeta = {
  title: 'String tie',
  summary: 'An envelope tied with string round two paper buttons unwinds its figure of eight turn by turn when you open it, and then the flap lifts.',
  play: 'click',
  mood: 'quiet',
  tags: ['card', 'document', 'envelope', 'open', 'paper'],
  height: 350,
};

export default function Demo() {
  return (
    <StringTie
      sheet={
        <>
          <strong style={{ fontSize: 15 }}>Supply agreement</strong>
          <p>Fjell Fabrics, shell cloth, 2027. Sign by 15 January.</p>
        </>
      }
    >
      <strong>Contracts 2027</strong>
      For Aksel Berg, by hand
    </StringTie>
  );
}
