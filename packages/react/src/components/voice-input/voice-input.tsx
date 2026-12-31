'use client';

import { CircleAlertIcon, MicIcon, SquareIcon, XIcon } from 'lucide-react';
import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { usePrefersReducedMotion } from '../../hooks/use-media-query.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { Spinner } from '../spinner/spinner.tsx';
import { Swap } from '../swap/swap.tsx';
import { useMicrophone, type MicrophoneOptions, type VoiceInputStatus } from './use-microphone.ts';

const defaultLabels = {
  group: 'Voice input',
  start: 'Start voice input',
  stop: 'Stop voice input',
  cancel: 'Cancel voice input',
  asking: 'Allow the microphone to continue.',
  listening: 'Listening',
  processing: 'Working on it',
  stopped: 'Stopped listening',
  cancelled: 'Voice input cancelled',
  denied: 'The microphone is blocked. Allow it in your browser’s site settings, then try again.',
  noDevice: 'No microphone was found. Connect one and try again.',
  unsupported: 'This browser cannot use the microphone here. Type your message instead.',
  failed: 'That did not work. Try again.',
};

export type VoiceInputLabels = typeof defaultLabels;

interface VoiceInputContextValue {
  status: VoiceInputStatus;
  start: () => Promise<void>;
  stop: () => void;
  cancel: () => void;
  level: () => number;
  disabled: boolean;
  transcript: string;
  labels: VoiceInputLabels;
}

const VoiceInputContext = createContext<VoiceInputContextValue | null>(null);

function useVoiceInput(): VoiceInputContextValue {
  const context = use(VoiceInputContext);
  if (!context) throw new Error('This part belongs inside <VoiceInput>.');
  return context;
}

export interface VoiceInputProps extends Omit<ComponentProps<'div'>, 'onCancel'> {
  /** Called when listening starts, with the live microphone, for your own speech recognition. */
  onStart?: MicrophoneOptions['onStart'];
  /** Called when the person stops. */
  onStop?: MicrophoneOptions['onStop'];
  /** Called when the person cancels. Nothing is handed over. */
  onCancel?: MicrophoneOptions['onCancel'];
  /**
   * Called with the recording when the person stops. Return a promise to show
   * that you are working on it. Without this nothing is recorded.
   */
  onAudio?: MicrophoneOptions['onAudio'];
  /** Called on every change of state. */
  onStatusChange?: (status: VoiceInputStatus) => void;
  /** The words so far, from your own speech recognition. */
  transcript?: string;
  /** Where the sound comes from, to pick a device. */
  getStream?: () => Promise<MediaStream>;
  /**
   * It stops by itself after this many seconds.
   * @default 120
   */
  maxSeconds?: number;
  /**
   * The button cannot be used.
   * @default false
   */
  disabled?: boolean;
  /** Translations of the built-in texts. */
  labels?: Partial<VoiceInputLabels>;
}

/**
 * Press to talk. It shows how loud the microphone hears you and gives the app
 * the audio. It never sends sound anywhere itself.
 */
function VoiceInput({
  onStart,
  onStop,
  onCancel,
  onAudio,
  onStatusChange,
  transcript = '',
  getStream,
  maxSeconds = 120,
  disabled = false,
  labels: own,
  className,
  children,
  onKeyDown,
  ...props
}: VoiceInputProps) {
  const labels = useLabels('voice-input', defaultLabels, own);
  const microphone = useMicrophone({ onStart, onStop, onCancel, onAudio, getStream, maxSeconds });
  const { status, cancel } = microphone;
  const last = useRef(status);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  const changed = useRef(onStatusChange);
  useEffect(() => {
    changed.current = onStatusChange;
  });

  useEffect(() => {
    const before = last.current;
    if (before === status) return;
    last.current = status;
    changed.current?.(status);
    if (status === 'listening') announce(labels.listening);
    else if (status === 'processing') announce(labels.processing);
    else if (status === 'idle' && before === 'listening') announce(labels.stopped);
  }, [status, labels]);

  const abandon = (): void => {
    if (status !== 'listening' && status !== 'asking' && status !== 'processing') return;
    // The cancel button goes away, so focus moves to the one that stays.
    root.current?.querySelector<HTMLElement>('[data-slot=voice-input-button]')?.focus();
    last.current = 'idle';
    cancel();
    changed.current?.('idle');
    announce(labels.cancelled);
  };

  const context: VoiceInputContextValue = { ...microphone, cancel: abandon, disabled, transcript, labels };

  return (
    <VoiceInputContext value={context}>
      <div
        ref={root}
        role="group"
        aria-label={labels.group}
        data-slot="voice-input"
        data-status={status}
        className={cn('flex w-full min-w-0 flex-col items-start gap-2', className)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || event.key !== 'Escape' || status === 'idle') return;
          if (status !== 'listening' && status !== 'asking' && status !== 'processing') return;
          // Escape ends the recording, not the dialog around it.
          event.preventDefault();
          event.stopPropagation();
          abandon();
        }}
        {...props}
      >
        {children ?? (
          <>
            <VoiceInputBar>
              <VoiceInputButton />
              <VoiceInputLevels />
              <VoiceInputCancel />
            </VoiceInputBar>
            <VoiceInputMessage />
            <VoiceInputTranscript />
          </>
        )}
      </div>
    </VoiceInputContext>
  );
}

/** The row of parts, cut from one block while it listens. */
function VoiceInputBar({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="voice-input-bar" className={cn('max-w-full sn-cut-x items-stretch', className)} {...props} />;
}

export interface VoiceInputButtonProps extends ButtonProps {
  className?: string;
}

/** Tap to start and tap to stop, or hold it down while you speak. */
function VoiceInputButton({ className, onClick, onPointerDown, onPointerUp, ...props }: VoiceInputButtonProps) {
  const { status, start, stop, cancel, disabled, labels } = useVoiceInput();
  const pressed = useRef<{ at: number; started: boolean } | null>(null);
  const listening = status === 'listening';

  const toggle = (): void => {
    if (status === 'listening') stop();
    else if (status === 'asking') cancel();
    else void start();
  };

  return (
    <Button
      data-slot="voice-input-button"
      variant={listening ? 'default' : 'outline'}
      size="icon"
      aria-label={listening || status === 'asking' ? labels.stop : labels.start}
      disabled={disabled || status === 'processing'}
      // Focus stays here while the app works.
      focusableWhenDisabled={status === 'processing'}
      // Alone it keeps all its corners. Beside the meter and the cross it is one of the cut parts.
      className={cn('touch-manipulation', status !== 'asking' && status !== 'listening' && status !== 'processing' && 'sn-whole', className)}
      onPointerDown={(event) => {
        onPointerDown?.(event);
        if (event.defaultPrevented || event.button !== 0 || disabled || status === 'processing') return;
        // It answers on press. Letting go later decides whether it was a tap or a hold.
        const idle = status !== 'listening' && status !== 'asking';
        pressed.current = { at: event.timeStamp, started: idle };
        if (idle) void start();
      }}
      onPointerUp={(event) => {
        onPointerUp?.(event);
        const press = pressed.current;
        if (press?.started && event.timeStamp - press.at > 500) stop();
      }}
      onClick={(event) => {
        onClick?.(event);
        const press = pressed.current;
        pressed.current = null;
        // The click that ends the starting press has nothing left to do.
        if (event.defaultPrevented || (press?.started && event.detail > 0)) return;
        toggle();
      }}
      {...props}
    >
      {status === 'processing' || status === 'asking' ? (
        <Spinner label="" />
      ) : (
        <Swap value={listening} effect="pop">
          {listening ? <SquareIcon aria-hidden="true" className="size-4 fill-current" /> : <MicIcon aria-hidden="true" className="size-4" />}
        </Swap>
      )}
    </Button>
  );
}

const BARS = 9;
const MIDDLE = (BARS - 1) / 2;

const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export interface VoiceInputLevelsProps extends ComponentProps<'div'> {}

/**
 * The voice as cut bars, loudest sound in the middle and moving outwards, with
 * the time beside them. It is there while listening.
 */
function VoiceInputLevels({ className, ...props }: VoiceInputLevelsProps) {
  const { status, level } = useVoiceInput();
  const bars = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [seconds, setSeconds] = useState(0);
  const listening = status === 'listening';

  useEffect(() => {
    const element = bars.current;
    if (!listening || !element) return;
    const items = [...element.children] as HTMLElement[];
    const shown = items.map(() => 0);
    const history = Array.from({ length: MIDDLE + 1 }, () => 0);
    const since = performance.now();
    let sampled = 0;
    let frame = 0;
    setSeconds(0);
    const draw = (now: number): void => {
      const heard = level();
      if (now - sampled > 55) {
        sampled = now;
        history.unshift(heard);
        history.pop();
        setSeconds(Math.floor((now - since) / 1000));
      }
      items.forEach((item, index) => {
        const target = reduced ? heard : (history[Math.abs(index - MIDDLE)] ?? 0);
        // Up at once, down over a moment, the way a voice sounds.
        const ease = target > shown[index]! ? 0.55 : 0.18;
        shown[index] = shown[index]! + (target - shown[index]!) * ease;
        item.style.scale = reduced ? `${Math.max(0.04, shown[index]!)} 1` : `1 ${Math.max(0.14, shown[index]!)}`;
      });
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      for (const item of items) item.style.scale = '';
    };
  }, [listening, level, reduced]);

  return (
    <div
      data-slot="voice-input-levels"
      data-open={listening || undefined}
      className={cn(
        'h-9 min-w-0 items-center gap-3 overflow-hidden rounded-lg border border-transparent bg-block px-3 text-secondary-foreground',
        // It is cut out of the button, and goes back into it when the listening stops.
        'hidden opacity-0 [clip-path:inset(0_100%_0_0_round_var(--radius))] [transition:clip-path_150ms_var(--ease-snap),opacity_150ms,display_150ms_allow-discrete] rtl:[clip-path:inset(0_0_0_100%_round_var(--radius))]',
        'data-open:flex data-open:opacity-100 data-open:[clip-path:inset(0_0_0_0_round_var(--cut-radius,3px))] data-open:[transition:clip-path_var(--spring-pop),opacity_100ms,display_150ms_allow-discrete]',
        'starting:data-open:opacity-0 starting:data-open:[clip-path:inset(0_100%_0_0_round_var(--radius))] starting:data-open:rtl:[clip-path:inset(0_0_0_100%_round_var(--radius))]',
        'motion-reduce:[clip-path:none]! motion-reduce:[transition:opacity_150ms,display_150ms_allow-discrete]!',
        className,
      )}
      {...props}
    >
      <div
        ref={bars}
        aria-hidden="true"
        data-slot="voice-input-bars"
        className="flex h-5 w-[3.25rem] shrink-0 items-center gap-0.5 motion-reduce:relative motion-reduce:h-2 motion-reduce:rounded-full motion-reduce:bg-border"
      >
        {Array.from({ length: reduced ? 1 : BARS }, (_, index) => (
          <span
            key={index}
            className={cn(
              'block rounded-xs bg-foreground forced-colors:bg-[CanvasText] forced-colors:[forced-color-adjust:none]',
              reduced ? 'h-full w-full origin-left rtl:origin-right' : 'h-full w-1 scale-y-[0.14]',
            )}
          />
        ))}
      </div>
      <span data-slot="voice-input-time" className="text-sm tabular-nums" dir="ltr">
        {clock(seconds)}
      </span>
    </div>
  );
}

export interface VoiceInputCancelProps extends ButtonProps {
  className?: string;
}

/** Throws away what was said. It is there while there is something to cancel. */
function VoiceInputCancel({ className, onClick, ...props }: VoiceInputCancelProps) {
  const { status, cancel, labels } = useVoiceInput();
  if (status !== 'listening' && status !== 'asking' && status !== 'processing') return null;
  return (
    <Button
      data-slot="voice-input-cancel"
      variant="secondary"
      size="icon"
      aria-label={labels.cancel}
      className={cn('transition-[opacity,scale] duration-150 starting:scale-90 starting:opacity-0', className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) cancel();
      }}
      {...props}
    >
      <XIcon aria-hidden="true" />
    </Button>
  );
}

/** What is going on, or what went wrong and what to do about it. */
function VoiceInputMessage({ className, ...props }: ComponentProps<'p'>) {
  const { status, labels } = useVoiceInput();
  const problem: ReactNode = { denied: labels.denied, 'no-device': labels.noDevice, unsupported: labels.unsupported, failed: labels.failed }[status as string];
  const text = problem ?? (status === 'asking' ? labels.asking : status === 'processing' ? labels.processing : null);
  return (
    <p
      data-slot="voice-input-message"
      // Errors are read when they appear. The other states are announced.
      role={problem ? 'alert' : undefined}
      className={cn('flex items-start gap-1.5 text-sm leading-5 text-pretty text-muted-foreground empty:hidden', problem && 'text-destructive-ink', className)}
      {...props}
    >
      {problem ? <CircleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> : null}
      {text ? <span>{text}</span> : null}
    </p>
  );
}

/** The words as your speech recognition hears them. */
function VoiceInputTranscript({ className, ...props }: ComponentProps<'p'>) {
  const { transcript } = useVoiceInput();
  return (
    <p data-slot="voice-input-transcript" dir="auto" className={cn('w-full min-w-0 text-sm leading-6 wrap-break-word empty:hidden', className)} {...props}>
      {transcript}
    </p>
  );
}

export { VoiceInput, VoiceInputBar, VoiceInputButton, VoiceInputCancel, VoiceInputLevels, VoiceInputMessage, VoiceInputTranscript };
export { useMicrophone, type MicrophoneOptions, type VoiceInputStatus, type VoiceRecording } from './use-microphone.ts';
