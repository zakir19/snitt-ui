'use client';

import { CheckIcon, DownloadIcon, XIcon } from 'lucide-react';
import { createContext, use, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode, type RefObject } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { isEditable } from '../../lib/keys.ts';
import { fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';
import { readableByScanner } from './colors.ts';
import { drawQR, QUIET, type QRCodeLevel, type QRCodeShape, type QRDrawing } from './qr.ts';

const defaultLabels = {
  label: 'QR code for {value}',
  empty: 'Nothing to encode yet',
  tooLong: 'Too much text for one QR code. Shorten it.',
  download: 'Download',
  downloaded: 'Download started',
  failed: 'Download failed',
};

export type QRCodeLabels = typeof defaultLabels;

interface QRCodeFile {
  drawing: QRDrawing;
  color: string;
  background: string;
  box: RefObject<HTMLDivElement | null>;
}

const QRCodeContext = createContext<{ file: QRCodeFile | undefined; labels: QRCodeLabels } | null>(null);

export interface QRCodeProps extends Omit<ComponentProps<'div'>, 'color'> {
  /** The text or link the code holds. */
  value: string;
  /** What a screen reader hears. Say where the code leads. Defaults to the value. */
  label?: string;
  /**
   * Width and height in pixels, with the quiet zone. It shrinks on a narrow screen.
   * @default 176
   */
  size?: number;
  /**
   * How much of the code can be damaged and still be read: L 7%, M 15%, Q 25%,
   * H 30%. With a `logo` it is always H.
   * @default 'M'
   */
  ecc?: QRCodeLevel;
  /**
   * The shape of the squares.
   * @default 'rounded'
   */
  shape?: QRCodeShape;
  /** An `svg` or `img` for the middle. The squares under it are left out. */
  logo?: ReactNode;
  /**
   * Any CSS colour for the squares. Swapped for black when a camera could not
   * read it against the background.
   * @default 'black'
   */
  color?: string;
  /**
   * Any solid, light CSS colour behind the code.
   * @default 'white'
   */
  background?: string;
  /** Replaces the built-in texts. */
  labels?: Partial<QRCodeLabels>;
}

/** Turns a link or a text into a code that a phone camera can open. */
function QRCode({
  value,
  label,
  size = 176,
  ecc = 'M',
  shape = 'rounded',
  logo,
  color = 'black',
  background = 'white',
  labels: own,
  className,
  children,
  ...props
}: QRCodeProps) {
  const labels = useLabels('qr-code', defaultLabels, own);
  const locale = useLocale();
  const hasLogo = Boolean(logo);
  const box = useRef<HTMLDivElement>(null);
  const layer = useRef<SVGSVGElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const [unreadable, setUnreadable] = useState(false);

  const drawing = useMemo(() => {
    if (!value) return undefined;
    try {
      return drawQR(value, ecc, shape, hasLogo);
    } catch {
      return null;
    }
  }, [value, ecc, shape, hasLogo]);

  const front = unreadable ? 'black' : color;
  const back = unreadable ? 'white' : background;
  const side = drawing ? drawing.count + QUIET * 2 : 0;

  // The colours may be variables, so they can only be measured where they land,
  // and again when the theme around them changes.
  useLayoutEffect(() => {
    const check = (): void => {
      if (!probe.current) return;
      const style = getComputedStyle(probe.current);
      setUnreadable(!readableByScanner(style.color, style.backgroundColor));
    };
    check();
    const changes = new MutationObserver(check);
    changes.observe(document.documentElement, { attributes: true });
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change', check);
    return () => {
      changes.disconnect();
      scheme.removeEventListener('change', check);
    };
  }, [color, background]);

  useEffect(() => {
    if (unreadable) console.warn(`QRCode: a camera cannot read ${color} on ${background}, so it is drawn black on white.`);
  }, [unreadable, color, background]);

  // A value picked or renewed cuts in from the top: the old code stays below a thin gap until
  // the new one has reached it. The old one is a copy of the picture.
  const last = useRef<{ key: string; picture: Node } | undefined>(undefined);
  const key = drawing ? drawing.modules + drawing.finders : '';
  useLayoutEffect(() => {
    const picture = layer.current;
    const before = last.current;
    last.current = picture ? { key, picture: picture.cloneNode(true) } : undefined;
    if (!picture || !before || before.key === key) return;
    for (const stale of box.current?.querySelectorAll('[data-ghost]') ?? []) stale.remove();
    for (const running of picture.getAnimations()) running.cancel();
    // Typing never animates: the code is simply right after each letter.
    if (isEditable(document.activeElement)) return;
    const ghost = before.picture as SVGSVGElement;
    ghost.setAttribute('data-ghost', '');
    ghost.removeAttribute('data-slot');
    picture.before(ghost);
    const options = { spring: 'settle', fill: 'both' } as const;
    motion(picture, { clipPath: ['inset(0 0 100% 0)', 'inset(0 0 0% 0)'] }, options);
    const leave = motion(ghost, { clipPath: ['inset(4% 0 0 0)', 'inset(104% 0 0 0)'] }, options);
    if (!leave) return ghost.remove();
    void leave.finished.then(
      () => {
        ghost.remove();
        for (const running of picture.getAnimations()) running.cancel();
      },
      () => undefined,
    );
  }, [key]);

  const name = label ?? fillLabel(locale, labels.label, { value: value.length > 120 ? `${value.slice(0, 120)}…` : value });

  return (
    <QRCodeContext value={{ file: drawing ? { drawing, color: front, background: back, box } : undefined, labels }}>
      <div data-slot="qr-code" className={cn('inline-flex max-w-full min-w-0 flex-col items-center gap-3', className)} {...props}>
        <span ref={probe} aria-hidden="true" className="hidden" style={{ color, backgroundColor: background }} />
        <div
          ref={box}
          data-slot="qr-code-image"
          data-unreadable={unreadable || undefined}
          role={drawing ? 'img' : undefined}
          aria-label={drawing ? name : undefined}
          className={cn(
            'relative isolate aspect-square max-w-full shrink-0 overflow-hidden rounded-xl border border-transparent forced-color-adjust-none',
            !drawing && 'grid place-items-center bg-muted p-4 text-center text-sm text-muted-foreground',
          )}
          style={{ width: size, backgroundColor: drawing ? back : undefined }}
        >
          {drawing ? (
            <>
              <svg
                ref={layer}
                data-slot="qr-code-picture"
                viewBox={`${-QUIET} ${-QUIET} ${side} ${side}`}
                aria-hidden="true"
                shapeRendering={shape === 'square' ? 'crispEdges' : 'geometricPrecision'}
                className="absolute inset-0 size-full"
                style={{ fill: front }}
              >
                <path d={drawing.modules} />
                <path d={drawing.finders} fillRule="evenodd" />
              </svg>
              {logo ? (
                <span
                  data-slot="qr-code-logo"
                  aria-hidden="true"
                  className="absolute top-1/2 grid -translate-y-1/2 place-items-center *:size-full *:object-contain"
                  style={{
                    color: front,
                    insetInlineStart: `${((side - drawing.hole + 1) / 2 / side) * 100}%`,
                    width: `${((drawing.hole - 1) / side) * 100}%`,
                    height: `${((drawing.hole - 1) / side) * 100}%`,
                  }}
                >
                  {logo}
                </span>
              ) : null}
            </>
          ) : (
            <span>{drawing === null ? labels.tooLong : labels.empty}</span>
          )}
        </div>
        {children}
      </div>
    </QRCodeContext>
  );
}

/** The logo as SVG markup at its place in the file, or nothing if it cannot be copied. */
function logoMarkup(box: HTMLElement, count: number, hole: number, color: string): string {
  const source = box.querySelector('[data-slot="qr-code-logo"] > *');
  const place = { x: (count - hole + 1) / 2, y: (count - hole + 1) / 2, width: hole - 1, height: hole - 1 };
  let element: Element | undefined;
  if (source instanceof SVGSVGElement) {
    element = source.cloneNode(true) as Element;
    element.removeAttribute('class');
    element.setAttribute('color', color);
  } else if (source instanceof HTMLImageElement && source.naturalWidth) {
    const canvas = document.createElement('canvas');
    canvas.width = source.naturalWidth;
    canvas.height = source.naturalHeight;
    canvas.getContext('2d')?.drawImage(source, 0, 0);
    element = document.createElementNS('http://www.w3.org/2000/svg', 'image');
    try {
      element.setAttribute('href', canvas.toDataURL());
    } catch {
      // A picture from another origin cannot be read, so the file goes without it.
      return '';
    }
  }
  if (!element) return '';
  for (const [name, value] of Object.entries(place)) element.setAttribute(name, String(value));
  return new XMLSerializer().serializeToString(element);
}

function svgFile({ drawing, color, background, box }: QRCodeFile, pixels: number): string {
  const side = drawing.count + QUIET * 2;
  // Variables mean nothing outside the page, so the file gets the colours they resolved to.
  const picture = box.current?.querySelector('[data-slot="qr-code-picture"]');
  const front = picture ? getComputedStyle(picture).fill : color;
  const back = box.current ? getComputedStyle(box.current).backgroundColor : background;
  const logo = box.current && drawing.hole ? logoMarkup(box.current, drawing.count, drawing.hole, front) : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixels}" height="${pixels}" viewBox="${-QUIET} ${-QUIET} ${side} ${side}"><rect x="${-QUIET}" y="${-QUIET}" width="${side}" height="${side}" fill="${back}"/><g fill="${front}"><path d="${drawing.modules}"/><path fill-rule="evenodd" d="${drawing.finders}"/></g>${logo}</svg>`;
}

async function toPng(svg: string, pixels: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = pixels;
    canvas.getContext('2d')?.drawImage(image, 0, 0, pixels, pixels);
    return await new Promise((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/png'),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface QRCodeDownloadProps extends Omit<ButtonProps, 'children'> {
  /**
   * `png` for documents and chat, `svg` for print.
   * @default 'png'
   */
  format?: 'png' | 'svg';
  /**
   * The file name, without the ending.
   * @default 'qr-code'
   */
  filename?: string;
  /**
   * Width and height of the file in pixels.
   * @default 1024
   */
  pixels?: number;
  /** The text on the button. */
  children?: ReactNode;
}

/** Saves the code above as a file. Put it inside `QRCode`. */
function QRCodeDownload({
  format = 'png',
  filename = 'qr-code',
  pixels = 1024,
  variant = 'outline',
  size = 'sm',
  children,
  onClick,
  disabled,
  ...props
}: QRCodeDownloadProps) {
  const context = use(QRCodeContext);
  const labels = context?.labels ?? defaultLabels;
  const [status, setStatus] = useState<'idle' | 'done' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    prepareAnnouncer();
    return () => clearTimeout(timer.current);
  }, []);

  const save = async (): Promise<void> => {
    const file = context?.file;
    if (!file) return;
    let next: 'done' | 'failed' = 'done';
    try {
      const svg = svgFile(file, pixels);
      const blob = format === 'svg' ? new Blob([svg], { type: 'image/svg+xml' }) : await toPng(svg, pixels);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${filename}.${format}`;
      link.click();
      // The browser reads the address after the click returns.
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      next = 'failed';
    }
    setStatus(next);
    announce(next === 'done' ? labels.downloaded : labels.failed, next === 'done' ? 'polite' : 'assertive');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus('idle'), 1600);
  };

  return (
    <Button
      data-slot="qr-code-download"
      data-status={status}
      variant={variant}
      size={size}
      disabled={disabled || !context?.file}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) void save();
      }}
      {...props}
    >
      <Swap value={status} effect="pop">
        {status === 'done' ? <CheckIcon aria-hidden="true" /> : status === 'failed' ? <XIcon aria-hidden="true" /> : <DownloadIcon aria-hidden="true" />}
      </Swap>
      {children ?? labels.download}
    </Button>
  );
}

export { QRCode, QRCodeDownload };
export type { QRCodeLevel, QRCodeShape } from './qr.ts';
