import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils.ts';

export interface ArtifactFrameProps extends Omit<ComponentProps<'iframe'>, 'srcDoc' | 'src' | 'sandbox' | 'title'> {
  /** The page or fragment to show. Treat it as untrusted: a model may have written it. */
  html: string;
  /** Names the frame for screen readers. */
  title: string;
  /**
   * Lets the page run its own scripts. It still cannot reach your page, its
   * storage or cookies, but a script can send the frame to another address and
   * take what the page holds with it.
   * @default false
   */
  allowScripts?: boolean;
}

/**
 * The page's own rules, placed ahead of anything it says: nothing is loaded from
 * the network, and only styles and inline pictures and fonts work.
 */
export function framePolicy(allowScripts: boolean): string {
  return [
    "default-src 'none'",
    "style-src 'unsafe-inline'",
    'img-src data: blob:',
    'font-src data:',
    'media-src data: blob:',
    ...(allowScripts ? ["script-src 'unsafe-inline'"] : []),
    "form-action 'none'",
    "base-uri 'none'",
  ].join('; ');
}

export function frameDocument(html: string, allowScripts: boolean): string {
  return `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${framePolicy(allowScripts)}"><meta name="viewport" content="width=device-width, initial-scale=1">${html}`;
}

/** Generated HTML, shut in: its own origin, no network, no forms, no pop-ups. */
function ArtifactFrame({ html, title, allowScripts = false, className, style, ...props }: ArtifactFrameProps) {
  return (
    <iframe
      data-slot="artifact-frame"
      title={title}
      // Never `allow-same-origin`: together with scripts it would undo the sandbox.
      sandbox={allowScripts ? 'allow-scripts' : ''}
      referrerPolicy="no-referrer"
      srcDoc={frameDocument(html, allowScripts)}
      className={cn('block h-full w-full border-0', className)}
      // A page that sets no colours of its own expects black on white, whatever the theme around it.
      style={{ colorScheme: 'light', backgroundColor: 'white', ...style }}
      {...props}
    />
  );
}

export { ArtifactFrame };
