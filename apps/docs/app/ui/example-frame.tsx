import { MoonIcon, PilcrowRightIcon, SunIcon } from 'lucide-react';
import { useId, useState } from 'react';
import { AnimatedIcon } from '@snitt-ui/react/animated-icon';
import { Button } from '@snitt-ui/react/button';
import { CodeBlock } from '@snitt-ui/react/code-block';
import { DirectionProviderLike } from './direction.tsx';
import { Toggle } from '@snitt-ui/react/toggle';
import { Tooltip, TooltipContent, TooltipTrigger } from '@snitt-ui/react/tooltip';
import { useTheme } from '@snitt-ui/react/theme-provider';
import { cn } from '@snitt-ui/react/lib/utils';
import type { Code } from '../lib/data.server.ts';
import { LiveExample } from './live-example.tsx';

/** An example you can use, with its code underneath, cut from the same block. */
export function ExampleFrame({
  component,
  id,
  title,
  example,
  open = false,
  className,
}: {
  component: string;
  id: string;
  title: string;
  example: Code;
  /** Shows the code from the start. */
  open?: boolean;
  className?: string;
}) {
  const [showCode, setShowCode] = useState(open);
  const [rtl, setRtl] = useState(false);
  const { resolvedTheme } = useTheme();
  const [other, setOther] = useState(false);
  const panel = useId();
  const opposite = resolvedTheme === 'dark' ? 'light' : 'dark';

  return (
    <div className={cn('grid page-cut', className)}>
      <div className={cn('page-piece rounded-t-2xl p-1.5 [transition:border-radius_var(--spring-move)]', showCode ? 'rounded-b-md' : 'rounded-b-2xl')}>
        <div role="group" aria-label={`${title}, live`} dir={rtl ? 'rtl' : undefined} className={cn('rounded-[0.65rem] bg-background text-foreground', other && opposite)}>
          <DirectionProviderLike rtl={rtl}>
            <div className="example-stage min-h-64 overflow-x-auto px-4 py-12 sm:px-10">
              <LiveExample component={component} id={id} />
            </div>
          </DirectionProviderLike>
        </div>
        <div className="flex items-center justify-between gap-2 pt-1.5">
          <Button variant="ghost" size="sm" aria-expanded={showCode} aria-controls={panel} onClick={() => setShowCode(!showCode)}>
            <AnimatedIcon name="chevron" active={showCode} />
            Code
          </Button>
          <div className="flex gap-1">
            <FrameToggle label={opposite === 'dark' ? 'In the dark theme' : 'In the light theme'} pressed={other} onPressedChange={setOther}>
              {opposite === 'dark' ? <MoonIcon aria-hidden="true" className="size-4" /> : <SunIcon aria-hidden="true" className="size-4" />}
            </FrameToggle>
            <FrameToggle label="Right to left" pressed={rtl} onPressedChange={setRtl}>
              <PilcrowRightIcon aria-hidden="true" className="size-4" />
            </FrameToggle>
          </div>
        </div>
      </div>
      <div id={panel} hidden={!showCode}>
        <CodeBlock code={example.code} lines={example.lines} className="rounded-t-md rounded-b-2xl" />
      </div>
    </div>
  );
}

/** A small switch beside a demo, with its name in a tooltip. */
export function FrameToggle({
  label,
  pressed,
  onPressedChange,
  children,
}: {
  label: string;
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Toggle variant="primary" size="sm" aria-label={label} pressed={pressed} onPressedChange={onPressedChange} className="px-0" />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
