import type { PieceMeta } from '../kit/meta.ts';
import { TapeBurnish } from './tape-burnish.tsx';

export const meta: PieceMeta = {
  title: 'Tape burnish',
  summary: 'Tape lies milky over a note and turns clear where you rub it down, with a few trapped bubbles to chase out.',
  play: 'drag',
  mood: 'quiet',
  tags: ['reveal', 'tape', 'note', 'rub', 'canvas'],
  film: ['drag:150,6:css=.sp-tape-burnish-tape canvas', 'drag:-140,6:css=.sp-tape-burnish-tape canvas', 'click:Rub it down', 'wait:300', 'wait:2000'],
  height: 300,
};

export default function Demo() {
  return (
    <TapeBurnish>
      Aksel, the green shell is patched and ready.
      <br />
      Pick it up from shelf 14 before Friday.
      <br />
      Maja
    </TapeBurnish>
  );
}
