import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Toggletip',
  category: 'overlays',
  summary: 'An info button that opens a short explanation on click or tap.',
  aliases: ['InfoTip', 'Info popover', 'Help icon'],
  anatomy: `<Toggletip>
  <ToggletipTrigger aria-label="About VAT" />
  <ToggletipContent>VAT is 25 % in Sweden and is included in the price.</ToggletipContent>
</Toggletip>`,
  parts: ['Toggletip', 'ToggletipTrigger', 'ToggletipContent'],
  motion:
    'The explanation spreads out of the mark as a growing circle, and is drawn back into it.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Works on touch, where tooltips do not.' },
    { id: 'field', title: 'Beside a field label', description: 'Keep what everyone needs in a field description.' },
    { id: 'long', title: 'Longer text' },
  ],
  keyboard: [
    { keys: ['Enter', 'Space'], does: 'Shows or hides the explanation.' },
    { keys: ['Escape'], does: 'Hides it.' },
  ],
  accessibility: {
    handled: [
      'The text is announced when it opens, and focus stays on the button.',
      'The button says whether it is open.',
      'On touch screens the small button has a 44 pixel target.',
    ],
    yours: ['Name the button after its subject with `aria-label` when there are several on a page.'],
  },
  usage: {
    use: ['A sentence or two of help for a term, a price or a setting.'],
    avoid: ['Naming an icon button. Use Tooltip.', 'Links, forms or buttons inside. Use Popover.'],
  },
  related: ['tooltip', 'popover', 'field'],
});
