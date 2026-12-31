import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Infinite scroll',
  category: 'collections',
  summary: 'Loads more as the end of a list comes near, with a button, retry and a clear end.',
  aliases: ['LoadMore', 'InfiniteList', 'EndlessScroll'],
  status: 'preview',
  anatomy: `<InfiniteScroll hasMore={hasMore} onLoadMore={fetchNextPage}>
  <ul>{orders.map((order) => <li key={order.id}>{order.id}</li>)}</ul>
</InfiniteScroll>`,
  parts: ['InfiniteScroll'],
  motion:
    'Scroll near the end and the next items rise in under the last one. The button spins in place while you wait, and when there is no more, two lines draw out from the closing words.',
  examples: [
    { id: 'basic', title: 'Loads as you scroll', description: 'Return the promise from `onLoadMore` and loading and errors are handled.' },
    { id: 'button', title: 'Only on request', description: 'Set `auto={false}` when the page has something below the list.' },
    { id: 'error', title: 'When loading fails', description: 'A failed promise shows the error with a way to try again.' },
    { id: 'fallback', title: 'With placeholders', description: 'Pass `fallback` to hold the place of the items on their way.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Reaches the button after the last item.' },
    { keys: ['Enter'], does: 'Loads more, or tries again.' },
  ],
  accessibility: {
    handled: [
      'A real button loads more, so nothing depends on scrolling.',
      'Loading, the number of new items, errors and the end are announced.',
      'When the button leaves at the end, focus moves to the end line.',
    ],
    yours: [
      'Render the items as a list and add to it. Do not replace the whole list.',
      'Give each item a stable key, so what is already there is not drawn again.',
    ],
  },
  usage: {
    use: ['Feeds and catalogues you browse from the top.'],
    avoid: ['When people need to reach the footer or return to a place. Use Pagination.', 'Thousands of items in one box. Use Virtual list.'],
  },
  related: ['virtual-list', 'pagination', 'skeleton'],
});
