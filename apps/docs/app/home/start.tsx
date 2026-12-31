import { CheckIcon, ChevronRightIcon, CopyIcon } from 'lucide-react';
import type { PointerEvent, ReactNode } from 'react';
import { Link } from 'react-router';
import { useClipboard } from '@snitt-ui/react/hooks/use-clipboard';

export const INSTALL = 'npm i @snitt-ui/react';

/** The light on the button follows the pointer. */
const follow = ({ currentTarget, clientX, clientY }: PointerEvent<HTMLElement>): void => {
  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty('--x', `${((clientX - left) / width) * 100}%`);
  currentTarget.style.setProperty('--y', `${((clientY - top) / height) * 100}%`);
};

/** The one action, and the line for people who already know. What else there is to do comes after them. */
export function Start({ children }: { children?: ReactNode }) {
  const { status, copy } = useClipboard();
  const Icon = status === 'copied' ? CheckIcon : CopyIcon;
  return (
    <div className="hm-start">
      <Link to="/components" prefetch="intent" className="hm-action" onPointerMove={follow}>
        Browse components
        <ChevronRightIcon aria-hidden="true" className="size-4" />
      </Link>
      <button type="button" className="hm-command" aria-label={`Copy ${INSTALL}`} onClick={() => copy(INSTALL)}>
        <span aria-hidden="true">$</span>
        <code>{INSTALL}</code>
        <Icon aria-hidden="true" className="size-4" />
      </button>
      {children}
      <span role="status" className="sr-only">
        {status === 'copied' ? 'Copied' : status === 'failed' ? 'That did not copy. Select the line instead.' : ''}
      </span>
    </div>
  );
}
