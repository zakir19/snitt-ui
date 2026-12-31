import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Tooltip',
  category: 'overlays',
  summary: 'A short label that appears next to a control on hover or focus.',
  aliases: ['Hint', 'Infotip'],
  anatomy: `<TooltipProvider>
  <Tooltip>
    <TooltipTrigger render={<Button size="icon" aria-label="Bold"><BoldIcon /></Button>} />
    <TooltipContent shortcut="mod+b">Bold</TooltipContent>
  </Tooltip>
</TooltipProvider>`,
  parts: ['TooltipProvider', 'Tooltip', 'TooltipTrigger', 'TooltipContent'],
  motion:
    'The first one waits a moment. After that, one label slides along the toolbar from button to button.',
  examples: [
    {
      id: 'basic',
      title: 'Icon buttons',
      description: 'The first one waits a moment. Move along and it glides to the next, taking its new size on the way.',
    },
    { id: 'shortcut', title: 'With a shortcut' },
    { id: 'sides', title: 'Sides' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Shows the tooltip of the control that takes focus, without a delay.' },
    { keys: ['Escape'], does: 'Hides the tooltip.' },
  ],
  accessibility: {
    handled: [
      'Shows on focus as well as hover, and the pointer can move onto it.',
      'Escape hides it.',
      'Describes its trigger, unless the trigger is already named with `aria-label`.',
    ],
    yours: [
      'Name icon buttons with `aria-label`. A tooltip is not a name.',
      'Touch screens do not show tooltips. Put anything people need on the page, or use Toggletip.',
    ],
  },
  usage: {
    use: ['Naming an icon button, or showing its shortcut.'],
    avoid: ['Help text people need. Use a field description or Toggletip.', 'Links or buttons inside. Use Popover.'],
  },
  related: ['toggletip', 'popover', 'hover-card'],
});
