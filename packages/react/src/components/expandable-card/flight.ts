/**
 * The way from the card to the window and back. The window is not scaled: it is
 * moved and uncovered with `clip-path`, so its text is sharp all the way. The
 * picture and the title travel inside it to where the card has them.
 */
import { motion, spring, type SpringSettings } from '../../lib/motion.ts';

/** Going back is quicker than coming out, and does not bounce. */
const AWAY: SpringSettings = { bounce: 0, duration: 280 };

/** Room around the window when it has landed, so its shadow is not cut off. */
const BLEED = 48;

/** Points along the way. Enough for the picture's edge to stay with the window's. */
const STEPS = Array.from({ length: 11 }, (_, at) => at / 10);

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

const boxOf = ({ left, top, width, height }: DOMRect): Box => ({ x: left, y: top, width, height });
const mix = (from: number, to: number, at: number): number => from + (to - from) * at;
const between = (from: Box, to: Box, at: number): Box => ({
  x: mix(from.x, to.x, at),
  y: mix(from.y, to.y, at),
  width: mix(from.width, to.width, at),
  height: mix(from.height, to.height, at),
});

/** The part of an element that can be seen right now: where it is, less what is clipped. */
function visible(element: HTMLElement): Box {
  const box = boxOf(element.getBoundingClientRect());
  const style = getComputedStyle(element);
  const inset = /^inset\((.*?)(?: round .*)?\)$/.exec(style.clipPath)?.[1];
  if (!inset) return box;
  const [top = 0, right = top, bottom = top, left = right] = inset.split(' ').map(Number.parseFloat);
  const scale = Number.parseFloat(style.scale) || 1;
  return {
    x: box.x + left * scale,
    y: box.y + top * scale,
    width: box.width - (left + right) * scale,
    height: box.height - (top + bottom) * scale,
  };
}

const still = (element: HTMLElement): void => {
  for (const running of element.getAnimations()) running.cancel();
};

const radiusOf = (element: HTMLElement): number => Number.parseFloat(getComputedStyle(element).borderStartStartRadius) || 0;

const clip = (frame: Box, seen: Box, scale: number, radius: number): string =>
  `inset(${(seen.y - frame.y) / scale}px ${(frame.x + frame.width - seen.x - seen.width) / scale}px ${(frame.y + frame.height - seen.y - seen.height) / scale}px ${(seen.x - frame.x) / scale}px round ${radius / scale}px)`;

/**
 * Sends the window out of the card, or back into it. Called again halfway, it
 * turns round from wherever it is.
 */
export function fly(popup: HTMLElement, card: HTMLElement, open: boolean, first: boolean): void {
  const part = (root: HTMLElement, name: string) => root.querySelector<HTMLElement>(`[data-slot=expandable-card-${name}]`);
  const media = part(popup, 'media');
  const title = part(popup, 'title');
  const cardMedia = part(card, 'media');
  const cardTitle = part(card, 'title');
  const followers = [...popup.querySelectorAll<HTMLElement>('[data-follow]')];
  const moving = [popup, media, title].filter((element): element is HTMLElement => element !== null);

  // Where everything is seen now, before anything is stopped.
  const running = popup.getAnimations().length > 0;
  const seenPopup = visible(popup);
  const seenMedia = media ? visible(media) : undefined;
  const seenTitle = title ? title.getBoundingClientRect() : undefined;
  const seenScale = title ? Number.parseFloat(getComputedStyle(title).scale) || 1 : 1;
  const faded = followers.map((element) => getComputedStyle(element).opacity);
  const radiusNow = running ? Number.parseFloat(/round ([\d.]+)px/.exec(getComputedStyle(popup).clipPath)?.[1] ?? '') : Number.NaN;
  moving.forEach(still);
  followers.forEach(still);
  still(card);
  // What was scrolled goes back to the top. The picture starts from where it was seen.
  if (!open) popup.scrollTop = 0;
  if (!open) card.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });

  const rtl = popup.matches(':dir(rtl)');
  const whole = boxOf(popup.getBoundingClientRect());
  const small = boxOf(card.getBoundingClientRect());
  /** The window starts with its reading corner on the card's. */
  const atCard: Box = { ...small, width: Math.min(small.width, whole.width), height: Math.min(small.height, whole.height) };
  if (rtl) atCard.x = small.x + small.width - atCard.width;

  const settings = open ? 'settle' : AWAY;
  const start = first ? atCard : running ? seenPopup : whole;
  const goal = open ? whole : atCard;
  const own = radiusOf(popup);
  const fromRadius = first ? radiusOf(card) : Number.isNaN(radiusNow) ? own : Math.min(radiusNow, own);
  const toRadius = open ? own : radiusOf(card);
  // How far the window itself is moved at each point.
  const moved = (box: Box) => ({
    x: (rtl ? box.x + box.width - whole.x - whole.width : box.x - whole.x),
    y: box.y - whole.y,
  });
  const path = STEPS.map((at) => moved(between(start, goal, at)));

  // Measured before anything is set moving again.
  const mediaRest = media ? boxOf(media.getBoundingClientRect()) : undefined;
  const titleRest = title ? title.getBoundingClientRect() : undefined;

  const play = (element: HTMLElement, frames: PropertyIndexedKeyframes) => {
    const flight = motion(element, frames, { spring: settings, fill: 'both' });
    if (open) void flight?.finished.then(() => flight.cancel()).catch(() => undefined);
  };

  const translate = path.map(({ x, y }) => `${x}px ${y}px`);
  const clipPath = STEPS.map((at) => {
    const box = between(start, goal, at);
    const { x, y } = moved(box);
    return clip({ ...whole, x: whole.x + x, y: whole.y + y }, box, 1, mix(fromRadius, toRadius, at));
  });
  // Landed, it is uncovered past its edges, where the shadow is. Only at the very
  // end: any earlier and the window would show beyond the picture.
  play(
    popup,
    open
      ? {
          offset: [...STEPS.slice(0, -1), 0.995, 1],
          translate: [...translate, translate.at(-1)!],
          clipPath: [...clipPath, `inset(${-BLEED}px ${-BLEED}px ${-BLEED}px ${-BLEED}px round ${own + BLEED}px)`],
        }
      : { translate, clipPath },
  );

  if (media && cardMedia && mediaRest && seenMedia) {
    // What is seen goes in a straight line from one picture to the other, and the
    // whole picture covers it the way object-fit does, so nothing stretches.
    const rest = mediaRest;
    const inCard = boxOf(cardMedia.getBoundingClientRect());
    const begin = first ? inCard : running ? seenMedia : rest;
    const end = open ? rest : inCard;
    const frames = STEPS.map((at) => {
      const seen = between(begin, end, at);
      const scale = Math.max(seen.width / rest.width, seen.height / rest.height) || 1;
      const full: Box = {
        x: seen.x + seen.width / 2 - (rest.width * scale) / 2,
        y: seen.y + seen.height / 2 - (rest.height * scale) / 2,
        width: rest.width * scale,
        height: rest.height * scale,
      };
      const window_ = path[at * 10]!;
      return {
        translate: `${full.x + full.width / 2 - rest.x - rest.width / 2 - window_.x}px ${full.y + full.height / 2 - rest.y - rest.height / 2 - window_.y}px`,
        scale: `${scale}`,
        clipPath: clip(full, seen, scale, 0),
      };
    });
    play(media, {
      translate: frames.map((frame) => frame.translate),
      scale: frames.map((frame) => frame.scale),
      clipPath: frames.map((frame) => frame.clipPath),
    });
  }

  if (title && cardTitle && titleRest && seenTitle) {
    const rest = titleRest;
    const inCard = cardTitle.getBoundingClientRect();
    const shrink = Number.parseFloat(getComputedStyle(cardTitle).fontSize) / Number.parseFloat(getComputedStyle(title).fontSize) || 1;
    title.style.transformOrigin = rtl ? '100% 0' : '0 0';
    const edge = (box: DOMRect) => (rtl ? box.right : box.left);
    const begin = first ? inCard : running ? seenTitle : rest;
    const beginScale = first ? shrink : running ? seenScale : 1;
    const end = open ? rest : inCard;
    play(title, {
      translate: STEPS.map(
        (at) =>
          `${mix(edge(begin), edge(end), at) - edge(rest) - path[at * 10]!.x}px ${mix(begin.top, end.top, at) - rest.top - path[at * 10]!.y}px`,
      ),
      scale: STEPS.map((at) => `${mix(beginScale, open ? 1 : shrink, at)}`),
    });
  }

  // The rest follows the window out, and is gone before it is back in the card.
  followers.forEach((element, at) => {
    element.animate?.(
      { opacity: [first ? '0' : faded[at]!, open ? '1' : '0'] },
      open
        ? { duration: 200, delay: first ? 80 : 0, easing: 'ease-out', fill: 'backwards' }
        : { duration: 100, easing: 'ease-out', fill: 'both' },
    );
  });

  // Landing, the card comes through, so what only it shows does not pop in.
  if (open) return;
  const land: KeyframeAnimationOptions = { duration: 80, delay: spring(AWAY).duration * 0.72, fill: 'both' };
  popup.animate?.({ opacity: [1, 0] }, land);
  card.animate?.({ opacity: [0, 1] }, { ...land, delay: (land.delay as number) - 40 });
}
