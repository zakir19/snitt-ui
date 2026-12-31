'use client';

import { Switch as SwitchPrimitive } from '@base-ui/react/switch';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { Spinner } from '../spinner/spinner.tsx';

export type SwitchSize = 'sm' | 'default';

const defaultLabels = { saving: 'Saving' };

export interface SwitchProps extends Omit<SwitchPrimitive.Root.Props, 'className' | 'children'> {
  /**
   * `sm` for dense lists and tables.
   * @default 'default'
   */
  size?: SwitchSize;
  /**
   * Set it while the change is being saved. The switch shows a spinner, ignores
   * presses and keeps focus. Keep `checked` at the new value, and set it back if
   * saving fails.
   * @default false
   */
  pending?: boolean;
  className?: string;
}

/** A setting that is on or off and applies at once. */
function Switch({
  size = 'default',
  pending = false,
  readOnly = false,
  className,
  checked,
  defaultChecked,
  onCheckedChange,
  ref,
  ...props
}: SwitchProps) {
  const labels = useLabels('switch', defaultLabels);
  const [own, setOwn] = useState(defaultChecked ?? false);
  const initial = useRef(own);
  // A form reset puts the hidden inputs back, so what is shown has to go with them.
  const watchForm = useCallback((node: HTMLElement | null) => {
    const form = node?.closest('form');
    if (!form) return;
    const restore = (event: Event): void => {
      if (!event.defaultPrevented) setOwn(initial.current);
    };
    form.addEventListener('reset', restore);
    return () => form.removeEventListener('reset', restore);
  }, []);
  const refs = useMemo(() => mergeRefs<HTMLElement>(watchForm, ref), [watchForm, ref]);

  useEffect(() => {
    prepareAnnouncer();
  }, []);
  // Only a change is news. A row that is drawn already saving says nothing.
  const wasPending = useRef(pending);
  useEffect(() => {
    if (pending && !wasPending.current) announce(labels.saving);
    wasPending.current = pending;
  }, [pending, labels.saving]);

  return (
    <SwitchPrimitive.Root
      ref={refs}
      checked={checked ?? own}
      onCheckedChange={(next, details) => {
        onCheckedChange?.(next, details);
        if (!details.isCanceled) setOwn(next);
      }}
      data-slot="switch"
      data-size={size}
      data-pending={pending ? '' : undefined}
      aria-busy={pending || undefined}
      readOnly={readOnly || pending}
      className={cn(
        'sn-focus sn-target relative inline-block shrink-0 cursor-pointer rounded-full border border-input bg-card align-middle select-none',
        size === 'sm' ? 'h-5 w-8' : 'h-6 w-10',
        '[transition:background-color_160ms,border-color_160ms] group-data-[orientation=inline]/field:mt-0!',
        'data-checked:border-primary data-checked:bg-primary',
        'data-invalid:border-destructive-edge',
        'data-readonly:cursor-default data-pending:cursor-progress data-disabled:cursor-not-allowed data-disabled:opacity-50',
        'forced-colors:forced-color-adjust-none forced-colors:border-[CanvasText] forced-colors:data-checked:border-[Highlight] forced-colors:data-checked:bg-[Highlight]',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb data-slot="switch-thumb" data-pending={pending ? '' : undefined} className="snitt-thumb">
        {pending ? (
          <Spinner label="" className={cn('starting:opacity-0', size === 'sm' ? 'size-2.5' : 'size-3')} />
        ) : null}
      </SwitchPrimitive.Thumb>
    </SwitchPrimitive.Root>
  );
}

export { Switch };
