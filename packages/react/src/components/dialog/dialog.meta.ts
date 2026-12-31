import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Dialog',
  category: 'overlays',
  summary: 'A window over the page for a short task that needs full attention.',
  aliases: ['Modal', 'Popup', 'Lightbox', 'Window'],
  anatomy: `<Dialog>
  <DialogTrigger render={<Button>Edit</Button>} />
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Edit customer</DialogTitle>
      <DialogDescription>Changes show up on new orders.</DialogDescription>
    </DialogHeader>
    <DialogBody />
    <DialogFooter>
      <DialogClose render={<Button variant="secondary">Cancel</Button>} />
      <Button>Save</Button>
    </DialogFooter>
  </DialogContent>
</Dialog>`,
  parts: [
    'Dialog',
    'DialogTrigger',
    'DialogContent',
    'DialogHeader',
    'DialogTitle',
    'DialogDescription',
    'DialogBody',
    'DialogFooter',
    'DialogClose',
  ],
  motion:
    'The window grows out of the button you pressed and shrinks back towards it. On a phone it comes up from the bottom edge.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'On a phone it opens as a sheet from the bottom edge.' },
    {
      id: 'scrolling',
      title: 'Long content',
      description: 'Only the body scrolls. The title and the actions stay in view.',
    },
    { id: 'sizes', title: 'Sizes' },
    {
      id: 'controlled',
      title: 'Controlled',
      description: 'Control it when something other than the trigger opens or closes it, such as a finished save.',
    },
  ],
  keyboard: [
    { keys: ['Escape'], does: 'Closes the dialog.' },
    { keys: ['Tab'], does: 'Moves to the next control and wraps around inside the dialog.' },
    { keys: ['Shift', 'Tab'], does: 'Moves to the previous control.' },
  ],
  accessibility: {
    handled: [
      'Focus moves in when it opens, stays inside, and goes back to the trigger when it closes.',
      'The page behind cannot be reached or scrolled.',
      'The title and description are read out when it opens.',
    ],
    yours: ['Always include a `DialogTitle`.', 'Ask before closing if someone would lose what they typed.'],
  },
  usage: {
    use: ['A short task that belongs to the page behind it, such as editing one record.'],
    avoid: [
      'Confirming something that cannot be undone. Use Alert dialog, which does not close by accident.',
      'Details people compare with the page. Use Drawer, or put them on the page.',
    ],
  },
  related: ['alert-dialog', 'drawer', 'popover'],
});
