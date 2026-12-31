'use client';

import { Field as FieldPrimitive } from '@base-ui/react/field';
import { CheckIcon, PipetteIcon, XIcon } from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from 'react';
import {
  ColorArea as AriaColorArea,
  ColorSlider as AriaColorSlider,
  ColorThumb,
  I18nProvider,
  SliderTrack,
  type Color,
} from 'react-aria-components';
import { flushSync } from 'react-dom';
import { useHydrated } from '../../hooks/use-hydrated.ts';
import { numberFormat } from '../../lib/intl.ts';
import { isComposing } from '../../lib/keys.ts';
import { glideFrom } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { Button } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../popover/popover.tsx';
import { SegmentedControl, SegmentedControlItem } from '../segmented-control/segmented-control.tsx';
import { Swap } from '../swap/swap.tsx';
import {
  contrastOn,
  fromRgba,
  hexOf,
  oklchOf,
  readColor,
  toRgba,
  writeColor,
  type ColorFormat,
} from './color.ts';

const defaultLabels = {
  title: 'Choose a colour',
  color: 'Colour',
  area: 'Saturation and brightness',
  hue: 'Hue',
  alpha: 'Opacity',
  format: 'Format',
  hex: 'Hex colour',
  red: 'Red',
  green: 'Green',
  blue: 'Blue',
  saturation: 'Saturation',
  lightness: 'Lightness',
  chroma: 'Chroma',
  swatches: 'Swatches',
  eyeDropper: 'Pick a colour from the screen',
  contrast: 'Contrast',
  passesAll: 'Passes AAA',
  passes: 'Passes AA',
  large: 'Large text only',
  fails: 'Too low for text',
};

export type ColorPickerLabels = typeof defaultLabels;

/** What a value that cannot be read is shown as. */
const FALLBACK = '#000000'; // lint-ok: raw-color - a value, not a style

interface ColorPickerContextValue {
  color: Color;
  /** The value as written in `format`. */
  text: string;
  alpha: boolean;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
  invalid: boolean;
  name: string | undefined;
  form: string | undefined;
  /** `glide` slides the thumbs to the new place, for a jump that nobody dragged. */
  set: (color: Color, options?: { glide?: boolean }) => void;
  commit: (color?: Color) => void;
  reset: () => void;
  labels: ColorPickerLabels;
  panel: RefObject<HTMLDivElement | null>;
}

const ColorPickerContext = createContext<ColorPickerContextValue | null>(null);
/** True inside `ColorPickerContent`, where the trigger already holds the form value. */
const InPopupContext = createContext(false);

function useColorPicker(): ColorPickerContextValue {
  const context = use(ColorPickerContext);
  if (!context) throw new Error('ColorPicker parts have to be inside a ColorPicker.');
  return context;
}

export interface ColorPickerProps {
  /** The colour, as hex, `rgb()`, `hsl()` or `oklch()`. */
  value?: string;
  /**
   * The starting colour when you do not control it.
   * @default 'black'
   */
  defaultValue?: string;
  /** Called while the colour changes, written in `format`. */
  onValueChange?: (value: string) => void;
  /** Called once a change is done: a drag let go, a swatch picked, a value typed. */
  onValueCommitted?: (value: string) => void;
  /**
   * How the value is written.
   * @default 'hex'
   */
  format?: ColorFormat;
  /**
   * Lets the colour be see-through, with a slider and a field for it.
   * @default false
   */
  alpha?: boolean;
  /** Whether the popover is open. */
  open?: boolean;
  /**
   * Whether it starts open.
   * @default false
   */
  defaultOpen?: boolean;
  /** Called when the popover opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Blocks all input and leaves it out of the form. */
  disabled?: boolean;
  /** Shows the colour without letting it change. */
  readOnly?: boolean;
  /** Marks the field as one that must be filled in. */
  required?: boolean;
  /** Marks it wrong. Inside a `Field` this happens by itself. */
  invalid?: boolean;
  /** Sends the value with the surrounding form under this name. */
  name?: string;
  /** The id of a form elsewhere on the page. */
  form?: string;
  /** Replaces the built-in texts. */
  labels?: Partial<ColorPickerLabels>;
  children: ReactNode;
}

/** Holds the colour. Put a trigger and content inside for a popover, or a panel to show it on the page. */
function ColorPicker({
  value,
  defaultValue = FALLBACK,
  onValueChange,
  onValueCommitted,
  format = 'hex',
  alpha = false,
  open,
  defaultOpen,
  onOpenChange,
  disabled = false,
  readOnly = false,
  required = false,
  invalid = false,
  name,
  form,
  labels,
  children,
}: ColorPickerProps) {
  const text = useLabels('color-picker', defaultLabels, labels);
  const locale = useLocale();
  const read = (source: string): Color => {
    const parsed = readColor(source) ?? readColor(FALLBACK)!;
    return alpha ? parsed : parsed.withChannelValue('alpha', 1);
  };
  const [own, setOwn] = useState(() => {
    const color = read(value ?? defaultValue);
    return { color, text: writeColor(color, format) };
  });
  // Our own copy is kept while the parent echoes it, so a grey does not lose its hue.
  const color = value === undefined || value === own.text ? own.color : read(value);
  const written = writeColor(color, format);
  const latest = useRef({ color, text: written });
  useLayoutEffect(() => {
    latest.current = { color, text: written };
  });
  const panel = useRef<HTMLDivElement>(null);

  const set = (next: Color, { glide = false } = {}): void => {
    if (disabled || readOnly) return;
    const solid = alpha ? next : next.withChannelValue('alpha', 1);
    const result = writeColor(solid, format);
    const changed = result !== latest.current.text;
    latest.current = { color: solid, text: result };

    const thumbs = glide ? [...(panel.current?.querySelectorAll<HTMLElement>('[data-slot=color-picker-thumb]') ?? [])] : [];
    const before = thumbs.map((thumb) => thumb.getBoundingClientRect());
    const apply = (): void => setOwn({ color: solid, text: result });
    if (glide) flushSync(apply);
    else apply();
    thumbs.forEach((thumb, index) => {
      const from = before[index]!;
      const to = thumb.getBoundingClientRect();
      glideFrom(thumb, { x: from.x - to.x, y: from.y - to.y });
    });

    if (changed) onValueChange?.(result);
  };

  const context: ColorPickerContextValue = {
    color,
    text: written,
    alpha,
    disabled,
    readOnly,
    required,
    invalid,
    name,
    form,
    set,
    commit: (next) => onValueCommitted?.(next ? writeColor(next, format) : latest.current.text),
    reset: () => set(read(defaultValue), { glide: true }),
    labels: text,
    panel,
  };

  return (
    <ColorPickerContext value={context}>
      <I18nProvider locale={locale}>
        <Popover open={open} defaultOpen={defaultOpen} onOpenChange={(next) => onOpenChange?.(next)}>
          {children}
        </Popover>
      </I18nProvider>
    </ColorPickerContext>
  );
}

/** A square of one colour, over a checkerboard where it lets light through. */
function Chip({ color, className, ...props }: ComponentProps<'span'> & { color: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('relative block shrink-0 overflow-clip border border-input snitt-color-checker forced-color-adjust-none', className)}
      {...props}
    >
      <span className="absolute inset-0" style={{ backgroundColor: color }} />
    </span>
  );
}

const shownText = (text: string): string => (text.startsWith('#') ? text.toUpperCase() : text);

export interface ColorPickerTriggerProps extends Omit<ComponentProps<'button'>, 'value' | 'color'> {
  /**
   * Height of the button.
   * @default 'default'
   */
  size?: 'sm' | 'default' | 'lg';
}

/**
 * The button that shows the colour and opens the picker. Give it children to
 * write something other than the value. Inside a `Field` the label and error
 * reach it by themselves.
 */
function ColorPickerTrigger({ id, ...props }: ColorPickerTriggerProps) {
  const { text, name, form, disabled, required } = useColorPicker();
  return (
    <FieldPrimitive.Control
      value={text}
      name={name}
      id={id}
      disabled={disabled || props.disabled}
      {...({
        form,
        required,
        'aria-label': props['aria-label'],
        'aria-describedby': props['aria-describedby'],
        ...(props['aria-labelledby'] ? { 'aria-labelledby': props['aria-labelledby'] } : null),
      } as object)}
      render={(control) => <TriggerFace {...props} control={control as unknown as ControlProps} />}
    />
  );
}

type ControlProps = Record<string, unknown> & { ref?: Ref<HTMLInputElement> };

function TriggerFace({ control, size = 'default', className, children, ref, ...props }: ColorPickerTriggerProps & { control: ControlProps }) {
  const context = useColorPicker();
  const textId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const { ref: controlRef, onFocus, onBlur, ...rest } = control;
  const attach = useMemo(() => mergeRefs(input, controlRef), [controlRef]);
  const both = useMemo(() => mergeRefs(button, ref), [ref]);

  const reset = useRef(context.reset);
  useEffect(() => {
    reset.current = context.reset;
  });
  useEffect(() => {
    const owner = input.current?.form;
    if (!owner) return;
    const restore = (event: Event): void => {
      if (!event.defaultPrevented) reset.current();
    };
    owner.addEventListener('reset', restore);
    return () => owner.removeEventListener('reset', restore);
  }, []);

  const report = (handler: unknown): void => {
    if (typeof handler === 'function') handler({ currentTarget: input.current, target: input.current, nativeEvent: {} });
  };
  const named = rest['aria-labelledby'] as string | undefined;
  const label = rest['aria-label'] as string | undefined;
  const invalid = context.invalid || rest['aria-invalid'] === true || rest['aria-invalid'] === 'true';
  const shown = children ?? shownText(context.text);

  return (
    <>
      <PopoverTrigger
        render={
          <Button
            ref={both}
            variant="outline"
            size={size}
            disabled={Boolean(rest.disabled)}
            // The name of the field, then the colour it holds.
            aria-labelledby={named ? `${named} ${textId}` : undefined}
            aria-label={named ? undefined : `${label ?? context.labels.color}, ${shownText(context.text)}`}
            aria-describedby={rest['aria-describedby'] as string | undefined}
            aria-invalid={invalid || undefined}
            {...props}
            className={cn(
              'min-w-0 justify-start gap-2 ps-1.5 font-normal tabular-nums aria-invalid:border-destructive-edge data-popup-open:bg-accent',
              size === 'lg' && 'ps-2',
              className,
            )}
            onFocus={(event) => {
              props.onFocus?.(event);
              report(onFocus);
            }}
            onBlur={(event) => {
              props.onBlur?.(event);
              if (!button.current?.hasAttribute('data-popup-open')) report(onBlur);
            }}
          />
        }
      >
        <Chip
          data-slot="color-picker-chip"
          color={hexOf(context.color)}
          className={cn(
            'size-6 rounded-sm [transition:border-radius_var(--spring-loose)] motion-reduce:transition-none in-data-popup-open:rounded-[50%]',
            size === 'sm' && 'size-5',
            size === 'lg' && 'size-7',
          )}
        />
        <span id={textId} className="min-w-0 truncate" dir="auto">
          {shown}
        </span>
      </PopoverTrigger>
      <input
        {...rest}
        ref={attach}
        aria-hidden="true"
        tabIndex={-1}
        data-slot="color-picker-input-value"
        // It has to stay editable to the browser, or the form would not check it.
        onChange={() => {}}
        className="pointer-events-none absolute size-px opacity-0"
        onFocus={() => button.current?.focus()}
      />
    </>
  );
}

export interface ColorPickerContentProps extends Omit<ComponentProps<typeof PopoverContent>, 'children'> {
  /** The parts to show. Without them you get the area, the sliders and the fields. */
  children?: ReactNode;
}

/** The popover with the picker in it. */
function ColorPickerContent({ align = 'start', className, children, ...props }: ColorPickerContentProps) {
  const { labels } = useColorPicker();
  return (
    <PopoverContent aria-label={labels.title} align={align} className={cn('w-64 p-3', className)} {...props}>
      <InPopupContext value>
        <ColorPickerPanel className="w-full">{children}</ColorPickerPanel>
      </InPopupContext>
    </PopoverContent>
  );
}

/** The picker itself, for showing on the page. */
function ColorPickerPanel({ className, children, ref, ...props }: ComponentProps<'div'>) {
  const { panel, name, form, text, disabled } = useColorPicker();
  const inPopup = use(InPopupContext);
  const both = useMemo(() => mergeRefs(panel, ref), [panel, ref]);
  return (
    <div ref={both} data-slot="color-picker-panel" className={cn('grid w-60 max-w-full min-w-0 gap-3', className)} {...props}>
      {children ?? (
        <>
          <ColorPickerArea />
          <ColorPickerSliders />
          <ColorPickerInput />
        </>
      )}
      {name && !inPopup ? <input type="hidden" name={name} form={form} value={text} disabled={disabled} /> : null}
    </div>
  );
}

interface ThumbProps {
  /** `ring` in the area, `blade` across a slider. */
  shape: 'ring' | 'blade';
  /** Near the top edge the loupe drops below the finger instead. */
  below?: boolean;
  className?: string;
}

/**
 * The piece you hold. It swells while you do, so the colour under it can be
 * judged, and on a touch screen it comes loose and rises clear of the finger.
 */
function Thumb({ shape, below = false, className }: ThumbProps) {
  return (
    <ColorThumb
      data-slot="color-picker-thumb"
      data-below={below || undefined}
      className={cn('group/thumb z-1', shape === 'ring' ? 'size-5' : 'top-1/2 h-5 w-3', className)}
      style={{ backgroundColor: 'transparent' }}
    >
      {({ color, isDragging }) => (
        <span
          data-slot="color-picker-lens"
          data-held={isDragging || undefined}
          style={{ backgroundColor: color.toString('css') }}
          className={cn(
            'pointer-events-none block size-full snitt-color-thumb [transition:scale_var(--spring-press),translate_var(--spring-pop)] motion-reduce:transition-none',
            'group-data-focus-visible/thumb:outline-2 group-data-focus-visible/thumb:outline-offset-2 group-data-focus-visible/thumb:outline-ring',
            shape === 'ring'
              ? 'rounded-full data-held:scale-140 motion-reduce:data-held:scale-100 pointer-coarse:data-held:-translate-y-11 pointer-coarse:data-held:scale-[2.2] pointer-coarse:group-data-below/thumb:data-held:translate-y-11'
              : 'rounded-[4px] data-held:scale-x-90 data-held:scale-y-135 motion-reduce:data-held:scale-100 pointer-coarse:data-held:-translate-y-9 pointer-coarse:data-held:scale-x-[2.4] pointer-coarse:data-held:scale-y-150',
          )}
        />
      )}
    </ColorThumb>
  );
}

export interface ColorPickerAreaProps {
  className?: string;
}

/** The square: saturation across, brightness up. Drag it, or use the arrow keys. */
function ColorPickerArea({ className }: ColorPickerAreaProps) {
  const { color, set, commit, disabled, readOnly, labels } = useColorPicker();
  return (
    <AriaColorArea
      data-slot="color-picker-area"
      aria-label={labels.area}
      colorSpace="hsb"
      xChannel="saturation"
      yChannel="brightness"
      value={color}
      onChange={set}
      onChangeEnd={commit}
      isDisabled={disabled}
      className={cn(
        'h-40 w-full cursor-crosshair touch-none rounded-lg data-disabled:cursor-not-allowed data-disabled:opacity-50',
        readOnly && 'pointer-events-none',
        className,
      )}
    >
      <Thumb shape="ring" below={color.getChannelValue('brightness') > 70} />
    </AriaColorArea>
  );
}

export interface ColorPickerSliderProps {
  /**
   * What it changes.
   * @default 'hue'
   */
  channel?: 'hue' | 'alpha';
  className?: string;
}

/** One strip: the hue, or how see-through the colour is. */
function ColorPickerSlider({ channel = 'hue', className }: ColorPickerSliderProps) {
  const { color, set, commit, disabled, readOnly, labels } = useColorPicker();
  return (
    <AriaColorSlider
      data-slot="color-picker-slider"
      data-channel={channel}
      aria-label={channel === 'hue' ? labels.hue : labels.alpha}
      colorSpace="hsb"
      channel={channel}
      value={color}
      onChange={set}
      onChangeEnd={commit}
      isDisabled={disabled}
      className={cn('w-full min-w-0 data-disabled:opacity-50', readOnly && 'pointer-events-none', className)}
    >
      <SliderTrack
        data-slot="color-picker-track"
        className="relative h-3 w-full cursor-pointer touch-none rounded-sm data-disabled:cursor-not-allowed pointer-coarse:h-6"
        style={({ defaultStyle }) => ({
          ...defaultStyle,
          background:
            channel === 'alpha'
              ? `${String(defaultStyle.background)}, repeating-conic-gradient(var(--border) 0 25%, var(--card) 0 50%) 0 0 / 8px 8px`
              : defaultStyle.background,
        })}
      >
        <Thumb shape="blade" />
      </SliderTrack>
    </AriaColorSlider>
  );
}

interface EyeDropperApi {
  open: () => Promise<{ sRGBHex: string }>;
}

export interface ColorPickerEyeDropperProps extends Omit<ComponentProps<'button'>, 'color'> {
  className?: string;
}

/** Picks a colour from anywhere on the screen. It only appears in browsers that can do that. */
function ColorPickerEyeDropper({ className, onClick, ...props }: ColorPickerEyeDropperProps) {
  const { color, set, commit, disabled, readOnly, labels } = useColorPicker();
  const hydrated = useHydrated();
  if (!hydrated || !('EyeDropper' in window)) return null;
  const Dropper = window.EyeDropper as new () => EyeDropperApi;
  return (
    <Button
      data-slot="color-picker-eye-dropper"
      variant="outline"
      size="icon-sm"
      aria-label={labels.eyeDropper}
      disabled={disabled || readOnly}
      className={className}
      onClick={async (event) => {
        onClick?.(event);
        let picked: Color | null = null;
        try {
          picked = readColor((await new Dropper().open()).sRGBHex);
        } catch {
          // Escape ends the eyedropper with an error. Nothing was picked.
        }
        if (!picked) return;
        const next = picked.withChannelValue('alpha', color.getChannelValue('alpha'));
        set(next, { glide: true });
        commit(next);
      }}
      {...props}
    >
      <PipetteIcon aria-hidden="true" />
    </Button>
  );
}

/** The sliders, with the eyedropper beside them. Without children: hue, and opacity when `alpha` is on. */
function ColorPickerSliders({ className, children, ...props }: ComponentProps<'div'>) {
  const { alpha } = useColorPicker();
  return (
    <div data-slot="color-picker-sliders" className={cn('flex min-w-0 items-center gap-3', className)} {...props}>
      <ColorPickerEyeDropper />
      <div className="grid min-w-0 flex-1 gap-3 px-1.5 py-1">
        {children ?? (
          <>
            <ColorPickerSlider channel="hue" />
            {alpha ? <ColorPickerSlider channel="alpha" /> : null}
          </>
        )}
      </div>
    </div>
  );
}

interface ChannelProps {
  name: string;
  value: string;
  /** Takes what was typed. Returns false when it cannot be read. */
  onText: (text: string) => boolean;
  /** Arrow keys. Left out for text such as hex. */
  onStep?: (by: number) => void;
  className?: string;
}

/** One typed value. It is applied on Enter or on leaving, and Escape takes it back. */
function Channel({ name, value, onText, onStep, className }: ChannelProps) {
  const { disabled, readOnly } = useColorPicker();
  const [draft, setDraft] = useState<string | null>(null);
  const apply = (): void => {
    if (draft === null) return;
    if (draft.trim() !== value) onText(draft);
    setDraft(null);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (isComposing(event)) return;
    if (event.key === 'Enter') {
      if (draft === null) return;
      event.preventDefault();
      apply();
    } else if (event.key === 'Escape' && draft !== null) {
      event.preventDefault();
      event.stopPropagation();
      setDraft(null);
    } else if (onStep && !readOnly && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      setDraft(null);
      onStep((event.key === 'ArrowUp' ? 1 : -1) * (event.shiftKey ? 10 : 1));
    }
  };
  return (
    <span data-slot="color-picker-channel" className={cn('flex min-w-0 flex-1 flex-col rounded-lg', className)}>
      <input
        aria-label={name}
        value={draft ?? value}
        disabled={disabled}
        readOnly={readOnly}
        inputMode={onStep ? 'decimal' : 'text'}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={apply}
        onKeyDown={onKeyDown}
        className="h-8 w-full min-w-0 sn-well rounded-[inherit] px-1 text-center text-sm tabular-nums pointer-coarse:h-11 pointer-coarse:text-base"
      />
    </span>
  );
}

interface FieldSpec {
  key: string;
  caption: string;
  name: string;
  value: string;
  onText: (text: string) => boolean;
  onStep?: (by: number) => void;
  wide?: boolean;
}

export interface ColorPickerInputProps extends Omit<ComponentProps<'div'>, 'children'> {
  /**
   * Which notation the fields start in. People can switch.
   * @default 'hex'
   */
  defaultFormat?: ColorFormat;
  /**
   * The notations to switch between. With one, the switch is left out.
   * @default ['hex', 'rgb', 'hsl', 'oklch']
   */
  formats?: readonly ColorFormat[];
}

const ALL_FORMATS: readonly ColorFormat[] = ['hex', 'rgb', 'hsl', 'oklch'];
const FORMAT_NAMES: Record<ColorFormat, string> = { hex: 'Hex', rgb: 'RGB', hsl: 'HSL', oklch: 'OKLCH' };

/** Typed values, in hex, RGB, HSL or OKLCH. A whole colour can be pasted into any of them. */
function ColorPickerInput({ defaultFormat = 'hex', formats = ALL_FORMATS, className, ...props }: ColorPickerInputProps) {
  const { color, alpha, set, commit, labels } = useColorPicker();
  const [format, setFormat] = useState<ColorFormat>(defaultFormat);

  const apply = (next: Color): void => {
    set(next, { glide: true });
    commit(next);
  };
  // A whole colour typed or pasted anywhere is taken as one.
  const whole = (text: string): boolean => {
    if (!/^\s*(?:#|[a-z]+\()/i.test(text)) return false;
    const parsed = readColor(text);
    if (parsed) apply(parsed);
    return true;
  };

  const number = (
    key: string,
    caption: string,
    name: string,
    current: number,
    max: number,
    step: number,
    write: (next: number) => Color,
    places = 0,
  ): FieldSpec => ({
    key,
    caption,
    name,
    value: String(Number(current.toFixed(places))),
    onText: (text) => {
      if (whole(text)) return true;
      const typed = Number.parseFloat(text.replace(',', '.'));
      if (Number.isNaN(typed)) return false;
      apply(write(Math.min(max, Math.max(0, typed))));
      return true;
    },
    onStep: (by) => {
      const next = write(Math.min(max, Math.max(0, Number((current + by * step).toFixed(places)))));
      set(next);
      commit(next);
    },
  });

  const opacity = color.getChannelValue('alpha');
  let fields: FieldSpec[];
  if (format === 'hex') {
    fields = [
      {
        key: 'hex',
        caption: 'Hex',
        name: labels.hex,
        value: hexOf(color).slice(0, 7).toUpperCase(),
        wide: true,
        onText: (text) => {
          const parsed = readColor(text);
          if (!parsed) return false;
          // Six digits say nothing about opacity, so what was chosen stays.
          const own = /^\s*#?(?:[\da-f]{3}|[\da-f]{6})\s*$/i.test(text);
          apply(own ? parsed.withChannelValue('alpha', opacity) : parsed);
          return true;
        },
      },
    ];
  } else if (format === 'rgb') {
    const rgba = toRgba(color);
    fields = (['r', 'g', 'b'] as const).map((key) =>
      number(key, key.toUpperCase(), { r: labels.red, g: labels.green, b: labels.blue }[key], rgba[key], 255, 1, (next) =>
        fromRgba({ ...rgba, a: opacity, [key]: next }),
      ),
    );
  } else if (format === 'hsl') {
    const hsl = color.toFormat('hsla');
    fields = (['hue', 'saturation', 'lightness'] as const).map((channel) =>
      number(channel, channel[0]!.toUpperCase(), labels[channel], hsl.getChannelValue(channel), channel === 'hue' ? 360 : 100, 1, (next) =>
        hsl.withChannelValue(channel, next).toFormat('hsba'),
      ),
    );
  } else {
    const lch = oklchOf(color);
    const write = (key: 'l' | 'c' | 'h', next: number): Color => {
      const changed = { ...lch, [key]: key === 'l' ? next / 100 : next };
      // Outside what a screen can show, the chroma gives way.
      return readColor(`oklch(${changed.l} ${changed.c} ${changed.h})`)!.withChannelValue('alpha', opacity);
    };
    fields = [
      number('l', 'L', labels.lightness, lch.l * 100, 100, 1, (next) => write('l', next), 1),
      number('c', 'C', labels.chroma, lch.c, 0.4, 0.005, (next) => write('c', next), 3),
      number('h', 'H', labels.hue, lch.h, 360, 1, (next) => write('h', next)),
    ];
  }
  if (alpha) {
    fields.push(number('a', 'A%', labels.alpha, opacity * 100, 100, 1, (next) => color.withChannelValue('alpha', next / 100)));
  }

  return (
    <div data-slot="color-picker-input" className={cn('grid min-w-0 gap-2', className)} {...props}>
      {/* A field of its own, or a `Field` around the picker would give the switch its name. */}
      {formats.length > 1 ? (
        <FieldPrimitive.Root className="min-w-0">
          <SegmentedControl
            size="sm"
            aria-label={labels.format}
            value={format}
            onValueChange={(next) => setFormat(next as ColorFormat)}
            className="w-full"
          >
            {formats.map((item) => (
              <SegmentedControlItem key={item} value={item} className="px-1 text-xs">
                {FORMAT_NAMES[item]}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </FieldPrimitive.Root>
      ) : null}
      {/* Codes read left to right in every language. */}
      <AutoHeight className="min-w-0">
      <div dir="ltr" className="grid min-w-0 gap-0.5">
        <div key={format} className="min-w-0 sn-cut-x transition-opacity duration-160 starting:opacity-0">
          {fields.map((field) => (
            <Channel
              key={field.key}
              name={field.name}
              value={field.value}
              onText={field.onText}
              onStep={field.onStep}
              className={cn(field.wide && 'flex-3')}
            />
          ))}
        </div>
        {/* One field is already named by the switch above it. */}
        {fields.length > 1 ? (
          <div aria-hidden="true" className="flex gap-(--cut,2px)">
            {fields.map((field) => (
              <span key={field.key} className={cn('min-w-0 flex-1 text-center text-xs text-muted-foreground', field.wide && 'flex-3')}>
                {field.caption}
              </span>
            ))}
          </div>
        ) : null}
      </div>
      </AutoHeight>
    </div>
  );
}

export interface ColorPickerSwatch {
  value: string;
  /** What the colour is called, such as “Moss”. Without it the colour is described. */
  label?: string;
}

export interface ColorPickerSwatchesProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The colours to offer, as strings or with a name each. */
  colors: readonly (string | ColorPickerSwatch)[];
}

/** Ready-made colours to pick from. The chosen one comes loose and turns round. */
function ColorPickerSwatches({ colors, className, ...props }: ColorPickerSwatchesProps) {
  const { color, alpha, set, commit, disabled, readOnly, labels } = useColorPicker();
  const locale = useLocale();
  const group = useId();
  const current = hexOf(color);
  return (
    <div
      role="radiogroup"
      aria-label={labels.swatches}
      data-slot="color-picker-swatches"
      className={cn('flex min-w-0 flex-wrap gap-2 p-1 pointer-coarse:gap-1.5 pointer-coarse:p-0.5', className)}
      {...props}
    >
      {colors.map((entry) => {
        const swatch = typeof entry === 'string' ? { value: entry } : entry;
        const parsed = readColor(swatch.value);
        if (!parsed) return null;
        const next = alpha ? parsed : parsed.withChannelValue('alpha', 1);
        const hex = hexOf(next);
        return (
          <label key={swatch.value} data-slot="color-picker-swatch" className="relative flex cursor-pointer has-disabled:cursor-not-allowed has-disabled:opacity-50">
            <input
              type="radio"
              name={group}
              value={hex}
              checked={hex === current}
              disabled={disabled}
              aria-label={swatch.label ?? next.getColorName(locale)}
              aria-readonly={undefined}
              onChange={() => {
                if (readOnly) return;
                set(next, { glide: true });
                commit(next);
              }}
              className="peer absolute inset-0 m-0 cursor-[inherit] appearance-none opacity-0"
            />
            <Chip
              color={hex}
              className={cn(
                'pointer-events-none size-6 rounded-sm pointer-coarse:size-8',
                '[transition:border-radius_var(--spring-loose),scale_var(--spring-pop),outline-offset_var(--spring-loose)] motion-reduce:transition-none',
                'peer-checked:rounded-[50%] peer-checked:outline-2 peer-checked:outline-offset-2 peer-checked:outline-foreground',
                'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring peer-active:scale-90 motion-reduce:peer-active:scale-100',
              )}
            />
          </label>
        );
      })}
    </div>
  );
}

export interface ColorPickerContrastProps extends Omit<ComponentProps<'div'>, 'children'> {
  /**
   * The background the colour will sit on.
   * @default 'white'
   */
  against?: string;
}

/** How well the colour reads as text on a background, by WCAG 2. */
function ColorPickerContrast({
  against = 'rgb(255, 255, 255)', // lint-ok: raw-color - a value, not a style
  className,
  ...props
}: ColorPickerContrastProps) {
  const { color, labels } = useColorPicker();
  const locale = useLocale();
  const background = readColor(against) ?? readColor(FALLBACK)!;
  const ratio = contrastOn(color, background);
  const verdict = ratio >= 7 ? labels.passesAll : ratio >= 4.5 ? labels.passes : ratio >= 3 ? labels.large : labels.fails;
  const good = ratio >= 4.5;
  const Icon = good ? CheckIcon : XIcon;
  return (
    <div data-slot="color-picker-contrast" className={cn('flex min-w-0 items-center gap-2.5 text-sm', className)} {...props}>
      <span
        aria-hidden="true"
        data-slot="color-picker-sample"
        className="grid size-9 shrink-0 place-items-center rounded-md border border-border font-semibold forced-color-adjust-none"
        style={{ backgroundColor: hexOf(background), color: hexOf(color) }}
      >
        Aa
      </span>
      <span className="flex min-w-0 flex-col leading-5">
        <span className="flex min-w-0 flex-wrap gap-x-1.5">
          <span className="text-muted-foreground">{labels.contrast}</span>
          <span className="flex font-medium" dir="ltr">
            <NumberTicker value={ratio} format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }} />
            {`:${numberFormat(locale).format(1)}`}
          </span>
        </span>
        <span className={cn('flex min-w-0 items-center gap-1 text-xs', good ? 'text-success-ink' : 'text-destructive-ink')}>
          <Swap value={good ? 'pass' : 'fail'} effect="pop">
            <Icon aria-hidden="true" className="size-3.5" />
          </Swap>
          <Swap value={verdict}>{verdict}</Swap>
        </span>
      </span>
    </div>
  );
}

export {
  ColorPicker,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerContrast,
  ColorPickerEyeDropper,
  ColorPickerInput,
  ColorPickerPanel,
  ColorPickerSlider,
  ColorPickerSliders,
  ColorPickerSwatches,
  ColorPickerTrigger,
};
export type { ColorFormat };
