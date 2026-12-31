import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Resizable',
  category: 'layout',
  summary: 'Panels that share a space, with cuts between them that can be dragged.',
  aliases: ['SplitPane', 'Splitter', 'ResizablePanels'],
  anatomy: `<ResizablePanelGroup>
  <ResizablePanel defaultSize="30%" />
  <ResizableHandle />
  <ResizablePanel />
</ResizablePanelGroup>`,
  parts: ['ResizablePanelGroup', 'ResizablePanel', 'ResizableHandle'],
  motion:
    'Point at a cut and it opens to show a grip, while the panels draw back without their content moving. They follow your drag exactly, and glide when you double-click or collapse one.',
  examples: [
    { id: 'basic', title: 'Two panels' },
    { id: 'nested', title: 'Panels inside panels' },
    {
      id: 'collapsible',
      title: 'Collapsible panel',
      description: 'Drag it past its smallest size, press Enter on the handle, or use your own button.',
    },
    { id: 'vertical', title: 'Stacked, with a grip' },
    { id: 'saved', title: 'Remembered sizes', description: '`autoSaveId` keeps the sizes in the browser.' },
  ],
  keyboard: [
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Resizes side-by-side panels.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Resizes stacked panels.' },
    { keys: ['Home', 'End'], does: 'Makes the panel before the handle as small or as large as it can be.' },
    { keys: ['Enter'], does: 'Collapses or expands a collapsible panel.' },
    { keys: ['F6'], does: 'Moves to the next handle.' },
  ],
  accessibility: {
    handled: ['Each handle is a separator with a value, so sizes can be changed without dragging.'],
    yours: ['Give handles their own `aria-label` when a page has several.'],
  },
  usage: {
    use: ['Tools where people decide how much room each part needs, such as mail, editors and order desks.'],
    avoid: ['Page layout that should simply respond to the screen. Use CSS grid.'],
  },
  related: ['app-shell', 'sidebar', 'scroll-area'],
});
