import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Popover',
  category: 'overlays',
  summary: 'A small surface next to a button, for settings or details that belong to it.',
  aliases: ['Popup', 'Flyout', 'Dropdown panel', 'Floating panel'],
  anatomy: `<Popover>
  <PopoverTrigger render={<Button>Delivery</Button>} />
  <PopoverContent>
    <PopoverHeader>
      <PopoverTitle>Delivery</PopoverTitle>
      <PopoverDescription>Where and when.</PopoverDescription>
    </PopoverHeader>
    <PopoverClose render={<Button>Done</Button>} />
  </PopoverContent>
</Popover>`,
  parts: [
    'Popover',
    'PopoverTrigger',
    'PopoverAnchor',
    'PopoverContent',
    'PopoverHeader',
    'PopoverTitle',
    'PopoverDescription',
    'PopoverClose',
  ],
  motion:
    'It unfolds from its button. When several buttons share one, it travels between them and takes the size it needs.',
  examples: [
    { id: 'basic', title: 'Basic' },
    {
      id: 'travel',
      title: 'One popover, several triggers',
      description: 'With a handle the surface travels from button to button and its content slides the same way.',
    },
    { id: 'anchor', title: 'Anchored elsewhere', description: 'It opens next to the anchor, not next to the button.' },
  ],
  keyboard: [
    { keys: ['Enter', 'Space'], does: 'Opens or closes the popover from its trigger.' },
    { keys: ['Tab'], does: 'Moves through the controls inside, then on through the page.' },
    { keys: ['Escape'], does: 'Closes it and returns to the trigger.' },
  ],
  accessibility: {
    handled: [
      'The trigger says whether it is open.',
      'It is a dialog named by its title, and focus returns to the trigger.',
      'It closes on a click outside.',
    ],
    yours: ['Give it a `PopoverTitle`, or an `aria-label` on `PopoverContent`.'],
  },
  usage: {
    use: ['A few settings or details that belong to one button.'],
    avoid: ['A list of actions. Use Dropdown menu.', 'A hint on hover. Use Tooltip.'],
  },
  related: ['tooltip', 'toggletip', 'hover-card', 'dropdown-menu'],
});
