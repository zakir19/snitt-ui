import type { PieceMeta } from '../kit/meta.ts';
import { InterlinearPull } from './interlinear-pull.tsx';

export const meta: PieceMeta = {
  title: 'Interlinear pull',
  summary: 'Pull the handle and the sentence opens up, the translation appears underneath and a thin tie joins each pair, even where the order crosses.',
  play: 'drag',
  mood: 'quiet',
  tags: ['translate', 'language', 'words', 'drag', 'gloss'],
  controls: { hint: { type: 'text', value: 'Pull to translate' } },
  height: 280,
};

export default function Demo({ hint = 'Pull to translate' }: { hint?: string }) {
  return (
    <InterlinearPull
      lang="sv"
      source={['Idag', 'syr', 'vi', 'din', 'jacka']}
      target={['We', 'sew', 'your', 'jacket', 'today']}
      pairs={[4, 1, 0, 2, 3]}
      hint={hint}
      style={{ fontSize: 26, fontWeight: 650, width: '100%', maxWidth: 460 }}
    />
  );
}
