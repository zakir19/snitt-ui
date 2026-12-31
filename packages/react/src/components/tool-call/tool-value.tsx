import { cn } from '../../lib/utils.ts';

/** JSON that never throws: cycles, big integers and functions are written as words. */
export function stringify(value: unknown): string {
  const seen = new WeakSet<object>();
  try {
    return (
      JSON.stringify(
        value,
        (_key, item: unknown) => {
          if (typeof item === 'bigint') return String(item);
          if (typeof item === 'function') return '[function]';
          if (item && typeof item === 'object') {
            if (seen.has(item)) return '[repeated]';
            seen.add(item);
          }
          return item;
        },
        2,
      ) ?? String(value)
    );
  } catch {
    return String(value);
  }
}

const isPlain = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;

const isSimple = (value: unknown): boolean => value === null || ['string', 'number', 'boolean'].includes(typeof value);

export interface ToolValueProps {
  /** Anything a tool took or returned, also half of it. */
  value: unknown;
  className?: string;
}

/** A readable fallback for any value: names and values for a flat object, JSON for the rest. */
function ToolValue({ value, className }: ToolValueProps) {
  if (isPlain(value) && Object.keys(value).length > 0 && Object.values(value).every(isSimple)) {
    return (
      <dl data-slot="tool-value" className={cn('grid grid-cols-[minmax(0,max-content)_minmax(0,1fr)] gap-x-4 gap-y-1', className)}>
        {Object.entries(value).map(([name, item]) => (
          <div key={name} className="contents">
            <dt className="max-w-40 truncate text-muted-foreground">{name}</dt>
            <dd className="min-w-0 wrap-anywhere whitespace-pre-wrap">{String(item)}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <pre
      data-slot="tool-value"
      tabIndex={0}
      dir="ltr"
      className={cn('sn-focus-inset max-h-48 overflow-auto rounded-md font-mono text-xs leading-5 whitespace-pre-wrap wrap-anywhere', className)}
    >
      {typeof value === 'string' ? value : stringify(value)}
    </pre>
  );
}

export { ToolValue };
