import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Carousel',
  category: 'layout',
  summary: 'Slides in a row that you swipe, drag, scroll or step through.',
  aliases: ['Slider', 'Slideshow', 'ImageCarousel'],
  anatomy: `<Carousel aria-label="New this week">
  <CarouselContent>
    <CarouselItem />
  </CarouselContent>
  <CarouselPrevious />
  <CarouselDots />
  <CarouselNext />
</Carousel>`,
  parts: [
    'Carousel',
    'CarouselContent',
    'CarouselItem',
    'CarouselPrevious',
    'CarouselNext',
    'CarouselDots',
    'CarouselThumbnails',
    'CarouselPlayPause',
  ],
  motion:
    'Swipe or drag and the slide in front comes loose and rounds off while the ones beside it stay cut tight. The current dot stretches across to the next.',
  examples: [
    { id: 'basic', title: 'One at a time' },
    { id: 'several', title: 'Several at once', description: 'Give the items a `basis`.' },
    { id: 'thumbnails', title: 'With thumbnails' },
    { id: 'vertical', title: 'Vertical' },
    { id: 'autoplay', title: 'Moving by itself', description: 'Off unless you ask. It waits while someone is looking.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Reaches the track, the slides in view and the buttons.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Turns the slides when the track has focus. Up and Down when vertical.' },
    { keys: ['Home', 'End'], does: 'Goes to the first or last slide.' },
  ],
  accessibility: {
    handled: [
      'Slides out of view cannot be focused or read.',
      'Where you are is announced after a button or a key.',
      'A carousel that moves by itself can be stopped, and waits under the pointer and focus.',
    ],
    yours: ['Name the carousel with `aria-label`.'],
  },
  usage: {
    use: ['A set of pictures or cards where seeing one or a few at a time is fine.'],
    avoid: ['Content everyone has to see. People rarely get past the first slide.'],
  },
  related: ['lightbox', 'scroll-area', 'tabs'],
});
