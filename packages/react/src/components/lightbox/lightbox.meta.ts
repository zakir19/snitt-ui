import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Lightbox',
  category: 'overlays',
  summary: 'A gallery where a thumbnail opens into the full picture, with zoom and swiping.',
  aliases: ['ImageViewer', 'Gallery', 'PhotoViewer', 'MediaViewer', 'ImageZoom'],
  anatomy: `<Lightbox>
  <LightboxGallery>
    <LightboxTrigger src="/jacket.jpg" alt="Green shell jacket" caption="Shell jacket, moss" />
    <LightboxTrigger src="/socks.jpg" alt="Grey wool socks" />
  </LightboxGallery>
  <LightboxContent />
</Lightbox>`,
  parts: ['Lightbox', 'LightboxGallery', 'LightboxTrigger', 'LightboxContent'],
  motion:
    'The thumbnail you press grows into the picture and goes back into it. Swipe to the next one, pinch or double tap to zoom, or pull the picture down to put it away.',
  examples: [
    { id: 'basic', title: 'A photo gallery', description: 'Give `width` and `height` so the picture has its shape before it loads.' },
    { id: 'single', title: 'One picture', description: 'With one picture there is no counter and there are no arrows.' },
    { id: 'controlled', title: 'Controlled', description: 'Open it from somewhere else and pick the picture with `index`.' },
  ],
  keyboard: [
    { keys: ['Enter'], does: 'Opens the picture from its thumbnail.' },
    { keys: ['ArrowRight'], does: 'Shows the next picture, or moves a zoomed one. Left arrow goes on in right-to-left.' },
    { keys: ['ArrowLeft'], does: 'Shows the previous picture, or moves a zoomed one.' },
    { keys: ['ArrowUp'], does: 'Moves a zoomed picture up.' },
    { keys: ['ArrowDown'], does: 'Moves a zoomed picture down.' },
    { keys: ['Home'], does: 'Shows the first picture.' },
    { keys: ['End'], does: 'Shows the last picture.' },
    { keys: ['+'], does: 'Zooms in.' },
    { keys: ['-'], does: 'Zooms out.' },
    { keys: ['0'], does: 'Shows the whole picture again.' },
    { keys: ['Escape'], does: 'Closes the viewer.' },
  ],
  accessibility: {
    handled: [
      'The viewer is a dialog. Focus stays inside and returns to the thumbnail of the last picture seen.',
      'Every gesture also has a button or a key: swipe, zoom and close.',
      'A new picture is announced with its position and description.',
      'With reduced motion the viewer fades and nothing flies.',
    ],
    yours: ['Write an `alt` that says what is in each picture.'],
  },
  usage: {
    use: ['Product photos, project pictures, anything people want to look at closely.'],
    avoid: ['A slideshow that is part of the page. Use Carousel.'],
  },
  related: ['carousel', 'image', 'dialog', 'expandable-card'],
});
