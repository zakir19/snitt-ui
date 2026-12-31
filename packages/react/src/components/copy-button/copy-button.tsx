'use client';

import { XIcon } from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { useClipboard } from '../../hooks/use-clipboard.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { AnimatedIcon } from '../animated-icon/animated-icon.tsx';
import { Button, type ButtonProps } from '../button/button.tsx';
import { Input, type InputProps } from '../input/input.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';
import { TextMorph } from '../text-morph/text-morph.tsx';

const defaultLabels = {
  copy: 'Copy',
  copied: 'Copied',
  failed: 'Copy failed',
  manual: 'Copy failed. The value is selected, so copy it with your keyboard.',
  value: 'Value to copy',
  show: 'Show value',
};

export type CopyLabels = typeof defaultLabels;
export type CopyStatus = 'idle' | 'copied' | 'failed';

/** The two sheets make way for a tick, or for a cross when the browser says no. */
function CopyIcon({ status }: { status: CopyStatus }) {
  return (
    <Swap value={status === 'failed'} effect="pop">
      {status === 'failed' ? <XIcon aria-hidden="true" /> : <AnimatedIcon name="copy" active={status === 'copied'} />}
    </Swap>
  );
}

export interface CopyButtonProps extends Omit<ButtonProps, 'value' | 'onCopy' | 'children'> {
  /** What goes on the clipboard. */
  value: string;
  /** Called after each try, with whether the browser allowed it. */
  onCopied?: (worked: boolean) => void;
  /**
   * How long “Copied” stays, in milliseconds.
   * @default 2000
   */
  timeout?: number;
  /** The visible text. An `icon` size shows none and uses it as the name. */
  children?: string;
  /** Replaces the built-in texts. */
  labels?: Partial<CopyLabels>;
}

/** Copies a value and says whether it worked. */
function CopyButton({
  value,
  onCopied,
  timeout = 2000,
  children,
  labels: own,
  variant = 'outline',
  size = 'default',
  onClick,
  'aria-label': ariaLabel,
  ...props
}: CopyButtonProps) {
  const labels = useLabels('copy-button', defaultLabels, own);
  const { status, copy } = useClipboard(timeout);
  const iconOnly = size.startsWith('icon');
  const idle = children ?? labels.copy;
  const text = status === 'copied' ? labels.copied : status === 'failed' ? labels.failed : idle;

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  const run = async (event: Parameters<NonNullable<ButtonProps['onClick']>>[0]): Promise<void> => {
    onClick?.(event);
    if (event.defaultPrevented) return;
    const worked = await copy(value);
    announce(worked ? labels.copied : labels.failed, worked ? 'polite' : 'assertive');
    onCopied?.(worked);
  };

  return (
    <Button
      data-slot="copy-button"
      data-status={status}
      variant={variant}
      size={size}
      aria-label={iconOnly ? (ariaLabel ?? idle) : ariaLabel}
      onClick={(event) => void run(event)}
      {...props}
    >
      <CopyIcon status={status} />
      {/* A button centres its text, which would shift every letter while the width is on its way. */}
      {iconOnly ? null : <TextMorph className="text-start">{text}</TextMorph>}
    </Button>
  );
}

/** Dots for a secret, with its last four characters when there is plenty to hide. */
const masked = (value: string): string => `${'•'.repeat(12)}${value.length >= 16 ? value.slice(-4) : ''}`;

export interface CopyFieldProps extends Omit<InputProps, 'value' | 'defaultValue' | 'readOnly' | 'type'> {
  /** The value shown and copied. */
  value: string;
  /**
   * Shows dots instead of the value, with a button to reveal it. Copying still
   * gives the real value.
   * @default false
   */
  secret?: boolean;
  /** Called after each try, with whether the browser allowed it. */
  onCopied?: (worked: boolean) => void;
  /**
   * How long “Copied” stays, in milliseconds.
   * @default 2000
   */
  timeout?: number;
  /** Replaces the built-in texts. */
  labels?: Partial<CopyLabels>;
}

/**
 * A value to take away, with the copy button cut off its end. When it is copied
 * a stroke runs across the value, to show what was taken.
 */
function CopyField({
  value,
  secret = false,
  onCopied,
  timeout = 2000,
  labels: own,
  size = 'default',
  disabled,
  className,
  onFocus,
  ref,
  ...props
}: CopyFieldProps) {
  const labels = useLabels('copy-button', defaultLabels, own);
  const { status, copy } = useClipboard(timeout);
  const [revealed, setRevealed] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const stroke = useRef<HTMLSpanElement>(null);
  const hidden = secret && !revealed;

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  const run = async (event: MouseEvent): Promise<void> => {
    if (event.defaultPrevented) return;
    const worked = await copy(value);
    onCopied?.(worked);
    if (worked) {
      announce(labels.copied);
      const rtl = input.current?.matches(':dir(rtl)');
      if (stroke.current) {
        motion(
          stroke.current,
          { clipPath: [rtl ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)', 'inset(0 0 0 0)'] },
          { duration: 220 },
        );
        motion(stroke.current, { opacity: [1, 1, 0] }, { duration: 620 });
      }
      return;
    }
    announce(labels.manual, 'assertive');
    // Selecting dots would copy dots, so the real value has to be on screen first.
    flushSync(() => setRevealed(true));
    input.current?.focus();
    input.current?.select();
  };

  return (
    <div data-slot="copy-field" className={cn('grid w-full min-w-0 gap-1.5', className)}>
      <div className="sn-cut-x isolate min-w-0">
        <span className="relative flex min-w-0 flex-1 rounded-lg">
          <Input
            ref={mergeRefs(input, ref)}
            size={size}
            readOnly
            disabled={disabled}
            aria-label={props['aria-labelledby'] || props.id ? undefined : (props['aria-label'] ?? labels.value)}
            dir={hidden ? undefined : 'ltr'}
            spellCheck={false}
            autoComplete="off"
            value={hidden ? masked(value) : value}
            onFocus={(event) => {
              onFocus?.(event);
              event.currentTarget.select();
            }}
            {...props}
            className="rounded-[inherit] text-ellipsis rtl:text-end"
          />
          <span
            ref={stroke}
            aria-hidden="true"
            data-slot="copy-field-stroke"
            className="pointer-events-none absolute inset-1 z-2 rounded-sm bg-primary/20 opacity-0"
          />
        </span>
        {secret ? (
          <Button
            data-slot="copy-field-reveal"
            variant="outline"
            size={size === 'sm' ? 'icon-sm' : size === 'lg' ? 'icon-lg' : 'icon'}
            aria-label={labels.show}
            aria-pressed={revealed}
            disabled={disabled}
            onClick={() => setRevealed((current) => !current)}
          >
            <AnimatedIcon name="eye" active={revealed} />
          </Button>
        ) : null}
        <Button
          data-slot="copy-field-button"
          data-status={status}
          variant="outline"
          size={size}
          disabled={disabled}
          onClick={(event) => void run(event)}
        >
          <CopyIcon status={status} />
          <TextMorph className="text-start">{status === 'copied' ? labels.copied : labels.copy}</TextMorph>
        </Button>
      </div>
      {status === 'failed' ? (
        <p data-slot="copy-field-error" className="text-sm leading-5 text-pretty text-destructive-ink">
          {labels.manual}
        </p>
      ) : null}
    </div>
  );
}

export { CopyButton, CopyField };
