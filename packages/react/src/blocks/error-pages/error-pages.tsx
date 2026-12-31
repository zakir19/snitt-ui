'use client';

import { useEffect, useState, type MouseEvent } from 'react';
import { MountainIcon } from 'lucide-react';
import { Button, LinkButton } from '@snitt-ui/react/button';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { Swap } from '@snitt-ui/react/swap';
import { announce, prepareAnnouncer } from '@snitt-ui/react/lib/announce';
import { cn } from '@snitt-ui/react/lib/utils';
import { Drawing, type Scene } from './drawing.tsx';

interface Page {
  /** The word in the switcher. */
  short: string;
  code?: string;
  title: string;
  text: string;
  action: string;
  /** What the page says once the way out has worked. */
  after?: { title: string; text: string };
}

const PAGES: Record<Scene, Page> = {
  lost: {
    short: '404',
    code: 'Error 404',
    title: 'This page is not here',
    text: 'The address may be old, or the product may have left the shop.',
    action: 'Go to the shop',
  },
  offline: {
    short: 'Offline',
    title: 'You are offline',
    text: 'Check the wifi or your mobile data, then try again.',
    action: 'Try again',
    after: { title: 'You are back online', text: 'The connection works again. Carry on where you were.' },
  },
  locked: {
    short: 'Access',
    code: 'Error 403',
    title: 'You cannot open this page',
    text: 'Sales reports are for store managers. You are signed in as aksel@nordlund.example.',
    action: 'Ask Maja for access',
  },
  works: {
    short: 'Closed',
    code: 'Error 503',
    title: 'We are working on the shop',
    text: 'Orders you have placed are not affected. We expect to be back by 14:00.',
    action: 'Check again',
    after: { title: 'The shop is open', text: 'We are done. Thank you for waiting.' },
  },
};

/** How many pieces the last drawing has to put back. */
const LOOKS = 4;

/** Stands in for a request to your server. */
const wait = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 900));

export default function ErrorPages() {
  // The switcher is here to show all four. In your app, keep the page you need.
  const [scene, setScene] = useState<Scene>('lost');
  const [step, setStep] = useState(0);
  const [tries, setTries] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [switched, setSwitched] = useState(false);
  const page = PAGES[scene];

  const show = (next: Scene): void => {
    setScene(next);
    setStep(0);
    setTries(0);
    setBusy(false);
    setNote('');
    setSwitched(true);
  };

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  // The offline page does not wait to be asked.
  useEffect(() => {
    if (scene !== 'offline') return;
    const back = (): void => {
      setStep(1);
      setNote('');
      announce('You are back online');
    };
    window.addEventListener('online', back);
    return () => window.removeEventListener('online', back);
  }, [scene]);

  const done = scene === 'works' ? step >= LOOKS : step > 0;

  const act = async (): Promise<void> => {
    if (scene === 'locked' && done) return;
    setBusy(true);
    setNote('');
    await wait();
    setBusy(false);
    if (scene === 'offline') {
      // The first try fails here, so you can see both answers.
      if (tries === 0) setNote('Still no connection. Try again in a moment.');
      else {
        setStep(1);
        announce('You are back online');
      }
      setTries(tries + 1);
    } else if (scene === 'locked') {
      setStep(1);
      setNote('Maja has your request. You get an email when she answers.');
    } else {
      setStep(step + 1);
      if (step + 1 >= LOOKS) announce('The shop is open');
      else setNote('Not open yet. We are still at it.');
    }
  };

  // Replace with your router. Here the drawing shows that the press was heard.
  const leave = (event: MouseEvent): void => {
    event.preventDefault();
    setStep(1);
    setNote('This is where the shop would open.');
  };

  const open = (scene === 'works' && done) || (scene === 'offline' && done);
  const words = (open && page.after) || page;
  const action = open ? 'Go to the shop' : scene === 'locked' && done ? 'Request sent' : page.action;

  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr_auto] bg-background text-foreground">
      <header className="flex items-center gap-2 px-4 py-4 font-semibold sm:px-6">
        <MountainIcon aria-hidden="true" className="size-5" />
        Nordlund & Co
      </header>

      <main className="mx-auto flex w-full max-w-lg flex-col items-center justify-center px-4 py-2 text-center sm:py-6">
        <Drawing scene={scene} step={step} />
        <div key={scene} className={cn('mt-4 flex min-h-44 flex-col items-center sm:mt-6', switched && 'transition-opacity duration-200 starting:opacity-0')}>
          <p className="min-h-5 text-sm text-muted-foreground tabular-nums">{page.code}</p>
          <h1 className="mt-2 text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl">{words.title}</h1>
          <p className="mt-3 max-w-sm text-base leading-7 text-pretty text-muted-foreground">{words.text}</p>
        </div>
        {/* A new page gets a new button, so one label never morphs into an unrelated one. */}
        <div key={`action-${scene}`} className="mt-4">
          {scene === 'lost' || open ? (
            <LinkButton size="lg" href="/" onClick={leave}>
              {action}
            </LinkButton>
          ) : (
            <Button
              size="lg"
              variant={scene === 'locked' && done ? 'secondary' : 'default'}
              loading={busy}
              aria-disabled={scene === 'locked' && done ? true : undefined}
              onClick={act}
            >
              <Swap value={action}>{action}</Swap>
            </Button>
          )}
        </div>
        <p role="status" className="mt-3 min-h-10 text-sm text-pretty text-muted-foreground">
          {note}
        </p>
      </main>

      <footer className="flex flex-col items-center gap-2 px-4 pb-6">
        <p id="preview-label" className="text-xs text-muted-foreground">
          Preview a page
        </p>
        <SegmentedControl aria-labelledby="preview-label" value={scene} onValueChange={(next) => show(next as Scene)} className="w-full max-w-sm">
          {(Object.keys(PAGES) as Scene[]).map((key) => (
            <SegmentedControlItem key={key} value={key} className="px-2">
              {PAGES[key].short}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </footer>
    </div>
  );
}
