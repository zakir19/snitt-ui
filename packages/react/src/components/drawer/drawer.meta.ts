import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Drawer',
  category: 'overlays',
  summary: 'A panel from the edge of the screen that follows your finger.',
  aliases: ['Sheet', 'BottomSheet', 'SidePanel', 'Offcanvas', 'SlideOver'],
  anatomy: `<Drawer side="bottom">
  <DrawerTrigger render={<Button>Filters</Button>} />
  <DrawerContent>
    <DrawerHeader>
      <DrawerTitle>Filters</DrawerTitle>
      <DrawerDescription>Narrow the list of orders.</DrawerDescription>
    </DrawerHeader>
    <DrawerBody />
    <DrawerFooter>
      <DrawerClose render={<Button>Show orders</Button>} />
    </DrawerFooter>
  </DrawerContent>
</Drawer>`,
  parts: [
    'Drawer',
    'DrawerTrigger',
    'DrawerContent',
    'DrawerHandle',
    'DrawerHeader',
    'DrawerTitle',
    'DrawerDescription',
    'DrawerBody',
    'DrawerFooter',
    'DrawerClose',
    'Sheet',
  ],
  motion:
    'It follows your finger, keeps the speed of your throw, and docks against the edge as it lands.',
  examples: [
    { id: 'basic', title: 'Basic', description: 'Swipe it down, press the cross or press Escape.' },
    {
      id: 'sheet',
      title: 'From the side',
      description: '`Sheet` is a drawer on the inline end. It mirrors in right-to-left languages.',
    },
    {
      id: 'snap-points',
      title: 'Snap points',
      description: 'Preset heights. The grab bar is a button too, so dragging is never needed.',
    },
    { id: 'form', title: 'With a form', description: 'A bottom drawer keeps the focused field above the phone keyboard.' },
    { id: 'nested', title: 'Nested', description: 'The one behind steps back and stays in sight.' },
  ],
  keyboard: [
    { keys: ['Escape'], does: 'Closes the drawer.' },
    { keys: ['Tab'], does: 'Moves to the next control. In a modal drawer it wraps around inside.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'On the grab bar, moves to a higher or lower snap point.' },
    { keys: ['Enter', 'Space'], does: 'On the grab bar, moves to the next snap point.' },
  ],
  accessibility: {
    handled: [
      'It is a dialog with a title and description, and focus returns to the trigger.',
      'Everything you can drag also has a button: close, and the grab bar for snap points.',
      'With reduced motion it fades. Dragging still follows the finger.',
    ],
    yours: ['Always include a `DrawerTitle`.', 'List snap points from the lowest to the highest.'],
  },
  usage: {
    use: ['Details, filters and short forms, mostly on phones.', 'A panel people keep open beside the page, with `modal={false}`.'],
    avoid: ['A yes or no question. Use Alert dialog.', 'Main navigation on a wide screen. Use Sidebar.'],
  },
  related: ['dialog', 'alert-dialog', 'sidebar', 'popover'],
});
