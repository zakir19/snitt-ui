'use client';

import { useRender } from '@base-ui/react/use-render';
import { ImageOffIcon } from 'lucide-react';
import { useLayoutEffect, useRef, useState, type ComponentProps, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { cn } from '../../lib/utils.ts';

export type ImageStatus = 'idle' | 'loading' | 'loaded' | 'error';

export interface ImageProps extends Omit<ComponentProps<'img'>, 'alt' | 'placeholder' | 'className'> {
  /** What the picture shows. Pass `""` when it is only decoration. */
  alt: string;
  /**
   * Width divided by height. Without it, `width` and `height` decide.
   * @default 4 / 3
   */
  ratio?: number;
  /** A very small version of the picture, shown blurred until the real one arrives. */
  placeholder?: string;
  /** Shown when the picture cannot be loaded. */
  fallback?: ReactNode;
  /** Your framework’s image component, for example `render={<NextImage />}`. */
  render?: ReactElement;
  /** Classes for the picture itself. `className` goes on the frame around it. */
  imageClassName?: string;
  /** Called when the picture starts loading, arrives or fails. */
  onLoadingStatusChange?: (status: ImageStatus) => void;
  className?: string;
}

/**
 * A picture that holds its place while it loads and comes into focus when it
 * arrives. One that is already there, from the cache, is simply shown.
 */
function Image({
  src,
  alt,
  width,
  height,
  ratio,
  placeholder,
  fallback,
  render,
  className,
  imageClassName,
  onLoadingStatusChange,
  onLoad,
  onError,
  ref,
  style,
  ...props
}: ImageProps) {
  // `idle` is what the server draws: a plain picture that works without scripts.
  const [state, setState] = useState<{ src: ImageProps['src']; status: ImageStatus }>({ src, status: 'idle' });
  // A set of sources is a picture too, also without `src`.
  const missing = !src && !props.srcSet;
  const status: ImageStatus = missing ? 'error' : state.src === src ? state.status : 'idle';
  const image = useRef<HTMLImageElement>(null);
  const report = useRef(onLoadingStatusChange);
  useLayoutEffect(() => {
    report.current = onLoadingStatusChange;
  });

  const settle = (next: ImageStatus): void => {
    setState({ src, status: next });
    report.current?.(next);
  };

  useLayoutEffect(() => {
    // No image event will ever come, so this is where the failure is told.
    if (missing) report.current?.('error');
    const element = image.current;
    if (!element || missing) return;
    let stale = false;
    const set = (next: ImageStatus): void => {
      if (stale) return;
      setState({ src, status: next });
      report.current?.(next);
    };
    if (!element.complete) set('loading');
    else if (element.naturalWidth > 0) set('loaded');
    // Complete without a width is broken, or a vector picture with no size of its own.
    else element.decode().then(() => set('loaded'), () => set('error'));
    return () => {
      stale = true;
    };
  }, [src, missing]);

  const failed = status === 'error';
  const picture = useRender({
    defaultTagName: 'img',
    render: render as useRender.RenderProp,
    ref: [image, ref ?? null],
    enabled: !failed,
    props: {
      'data-slot': 'image-picture',
      src: typeof src === 'string' && src ? src : undefined,
      alt,
      width,
      height,
      className: cn(
        'absolute inset-0 size-full object-cover',
        '[transition:opacity_320ms_ease-out,scale_var(--spring-settle)]',
        // Hidden at once, shown gently: only the arrival is animated.
        'group-data-[status=loading]/image:scale-[1.06] group-data-[status=loading]/image:opacity-0 group-data-[status=loading]/image:transition-none',
        'motion-reduce:scale-100 motion-reduce:[transition:opacity_200ms]',
        imageClassName,
      ),
      onLoad: (event: React.SyntheticEvent<HTMLImageElement>) => {
        settle('loaded');
        onLoad?.(event);
      },
      onError: (event: React.SyntheticEvent<HTMLImageElement>) => {
        settle('error');
        onError?.(event);
      },
      ...props,
    },
  });

  const shape = ratio ?? (Number(width) && Number(height) ? Number(width) / Number(height) : 4 / 3);

  return (
    <span
      data-slot="image"
      data-status={status}
      // The width is a default that a class such as `w-full` can replace.
      className={cn('group/image relative block w-(--snitt-image-width,100%) max-w-full overflow-hidden rounded-lg bg-muted', className)}
      style={
        {
          aspectRatio: shape,
          '--snitt-image-width': typeof width === 'number' || /^\d+$/.test(width ?? '') ? `${width}px` : width,
          ...style,
        } as CSSProperties
      }
    >
      {placeholder && !failed ? (
        <img
          aria-hidden="true"
          alt=""
          src={placeholder}
          data-slot="image-placeholder"
          className="absolute inset-0 size-full scale-110 object-cover blur-lg transition-opacity delay-200 duration-300 group-data-[status=loaded]/image:opacity-0"
        />
      ) : null}
      {failed ? (
        <span
          data-slot="image-fallback"
          role={alt ? 'img' : undefined}
          aria-label={alt || undefined}
          className="absolute inset-0 flex items-center justify-center rounded-[inherit] border border-transparent text-muted-foreground transition-opacity duration-200 starting:opacity-0"
        >
          {fallback ?? <ImageOffIcon aria-hidden="true" className="size-6" />}
        </span>
      ) : (
        picture
      )}
    </span>
  );
}

export { Image };
