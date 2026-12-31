import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Tone pad',
  category: 'ai',
  summary: 'Two directions of tone in one square: drag the dot and say how a text should change.',
  aliases: ['ToneDial', 'ToneSelector', 'XYPad', '2D slider', 'Style matrix', 'Rewrite controls'],
  status: 'preview',
  anatomy: `<TonePad
  aria-label="Tone"
  x={['More formal', 'Friendlier']}
  y={['Shorter', 'Longer']}
  onValueCommit={(tone) => rewrite(toneInstruction(tone, ends))}
/>`,
  parts: ['TonePad'],
  motion: 'Two cuts cross under the dot and go where it goes, so the four pieces grow and shrink with it. Let go, and it all slides to the nearest stop.',
  examples: [
    { id: 'rewrite', title: 'Rewriting an email', description: 'With Rewrite beside it, the words travel to their new places.' },
    { id: 'instruction', title: 'What the model gets', description: '`toneInstruction` turns the dot into one sentence for the prompt. On a server, import it from `@snitt-ui/react/tone-pad/tone`.' },
  ],
  keyboard: [
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Moves the dot one stop sideways.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves the dot one stop up or down.' },
    { keys: ['Home', 'End'], does: 'Moves it to the edge, in the direction used last.' },
    { keys: ['Tab'], does: 'Goes from the sideways to the upright direction, then on.' },
  ],
  accessibility: {
    handled: [
      'Both directions are sliders that say where they are in words, such as “Much shorter”.',
      'Pressing a word or a spot on the pad does the same as dragging.',
    ],
    yours: ['Name it with `aria-label`.', 'Use comparatives for the ends, so “A little” and “Much” fit in front of them.'],
  },
  usage: {
    use: ['Length and tone of a draft, or any two qualities that go together.'],
    avoid: ['One direction. Use Slider.', 'Styles with names. Use Segmented control or Select.'],
  },
  related: ['rewrite', 'slider', 'prompt-input'],
});
