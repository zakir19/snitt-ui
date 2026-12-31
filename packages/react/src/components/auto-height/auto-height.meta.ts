import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Auto height',
  category: 'motion',
  summary: 'A box that follows the height of its content with a spring.',
  aliases: ['AnimateHeight', 'ResizablePanel', 'SmoothHeight'],
  anatomy: `<AutoHeight>{content}</AutoHeight>`,
  parts: ['AutoHeight'],
  motion:
    'When the content changes, the box springs to its new height instead of jumping. When only the window changes size, it follows at once.',
  examples: [{ id: 'basic', title: 'Basic', description: 'Nothing to configure. It notices when the content changes size.' }],
  accessibility: { handled: ['With reduced motion the new height is there at once.'] },
  related: ['collapsible', 'accordion', 'swap'],
});
