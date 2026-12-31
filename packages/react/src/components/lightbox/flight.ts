/**
 * The picture's way out of its thumbnail and back into it. The picture keeps its
 * own shape the whole way: it is scaled evenly and cropped with `clip-path`, so
 * a square thumbnail opens up into a wide photo without stretching.
 */
export interface Frame {
  translate: string;
  scale: string;
  clipPath: string;
}

export const FULL_CLIP = 'inset(0px 0px 0px 0px round 0px)';

/** Puts a picture that rests at `base` where `rect` is. */
export function placeAt(base: DOMRect, rect: DOMRect): Pick<Frame, 'translate' | 'scale'> {
  const x = rect.left + rect.width / 2 - base.left - base.width / 2;
  const y = rect.top + rect.height / 2 - base.top - base.height / 2;
  return { translate: `${x}px ${y}px`, scale: `${rect.width / base.width}` };
}

/** Covers a thumbnail the way `object-fit: cover` does, with its corners. */
export function cover(base: DOMRect, thumbnail: DOMRect, radius: number): Frame {
  const scale = Math.max(thumbnail.width / base.width, thumbnail.height / base.height) || 1;
  const x = Math.max(0, (base.width - thumbnail.width / scale) / 2);
  const y = Math.max(0, (base.height - thumbnail.height / scale) / 2);
  const middle = new DOMRect(
    thumbnail.left + thumbnail.width / 2 - (base.width * scale) / 2,
    thumbnail.top + thumbnail.height / 2 - (base.height * scale) / 2,
    base.width * scale,
    base.height * scale,
  );
  return { ...placeAt(base, middle), clipPath: `inset(${y}px ${x}px ${y}px ${x}px round ${radius / scale}px)` };
}
