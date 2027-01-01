import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { CopyButton } from '@snitt-ui/react/copy-button';
import { SPRINGS, spring, travel, type SpringName, type SpringSettings } from '@snitt-ui/react/lib/motion';
import { Slider } from '@snitt-ui/react/slider';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { pageMeta } from '../lib/meta.ts';
import { FrameScrubber } from '../ui/frame-scrubber.tsx';
import { LiveExample } from '../ui/live-example.tsx';
import { SpeedControl } from '../ui/speed-control.tsx';
import { SpringCurve } from '../ui/spring-curve.tsx';

export const meta = () =>
  pageMeta({
    title: 'CSS spring animations for React, live',
    description: 'Try five springs that run as plain CSS, a kit of moving parts for React, and a slider that lets you look inside a movement frame by frame.',
    trail: [['Motion', '/motion']],
  });

const PURPOSE: Record<SpringName, string> = {
  press: 'A control answering a finger, a gap opening.',
  move: 'Something sliding to a new place.',
  pop: 'Something small arriving: a menu, a tick.',
  settle: 'Something large arriving: a dialog, a panel.',
  loose: 'A part coming loose. Rare moments of success.',
};
const NAMES = Object.keys(SPRINGS) as SpringName[];

const KIT = [
  { name: 'glider', title: 'Glider', text: 'One background that slides between the items of a group.' },
  { name: 'text-morph', title: 'Text morph', text: 'A word becomes another by moving the letters both have.' },
  { name: 'number-ticker', title: 'Number ticker', text: 'Digits roll up or down when a number changes.' },
  { name: 'animated-icon', title: 'Animated icon', text: 'Icons that turn into their opposite.' },
  { name: 'status-icon', title: 'Status icon', text: 'Waiting, then done or failed.' },
  { name: 'swap', title: 'Swap', text: 'One label or icon trades places with another.' },
];

function SpringLab() {
  const [name, setName] = useState<SpringName>('move');
  const [settings, setSettings] = useState<SpringSettings>(SPRINGS.move);
  const runner = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLButtonElement>(null);
  const [atEnd, setAtEnd] = useState(false);
  const { duration, easing } = spring(settings);

  const run = (): void => {
    const distance = (track.current?.clientWidth ?? 0) - (runner.current?.clientWidth ?? 0) - 12;
    const next = !atEnd;
    setAtEnd(next);
    requestAnimationFrame(() => {
      if (runner.current) travel(runner.current, 'translate', [next ? -distance : distance, 0], { spring: settings });
    });
  };

  return (
    <div className="grid page-cut lg:grid-cols-[1fr_1fr]">
      <div className="page-piece grid content-start gap-7 rounded-s-3xl p-6 max-lg:rounded-se-3xl max-lg:rounded-es-lg sm:p-8">
        <SegmentedControl
          aria-label="Spring"
          value={name}
          onValueChange={(value) => {
            setName(value as SpringName);
            setSettings(SPRINGS[value as SpringName]);
          }}
          className="w-fit max-w-full"
        >
          {NAMES.map((option) => (
            <SegmentedControlItem key={option} value={option} className="capitalize">
              {option}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <p className="text-muted-foreground">{PURPOSE[name]}</p>
        <Slider
          aria-label="Bounce"
          min={0}
          max={0.6}
          step={0.01}
          value={settings.bounce}
          onValueChange={(value) => setSettings({ ...settings, bounce: value as number })}
          format={{ minimumFractionDigits: 2 }}
        >
          <span className="text-sm font-medium">Bounce</span>
          <span className="text-end text-sm text-muted-foreground tabular-nums">{settings.bounce.toFixed(2)}</span>
        </Slider>
        <Slider
          aria-label="Time"
          min={100}
          max={900}
          step={10}
          value={settings.duration}
          onValueChange={(value) => setSettings({ ...settings, duration: value as number })}
          format={{ style: 'unit', unit: 'millisecond' }}
        >
          <span className="text-sm font-medium">Time</span>
          <span className="text-end text-sm text-muted-foreground tabular-nums">{settings.duration} ms</span>
        </Slider>
        <CopyButton value={`--spring-${name}: ${Math.round(duration)}ms ${easing};`} variant="outline" className="w-fit">
          Copy as CSS
        </CopyButton>
      </div>
      <div className="page-piece grid content-between gap-8 rounded-e-3xl p-6 max-lg:rounded-ss-lg max-lg:rounded-es-3xl sm:p-8">
        <SpringCurve settings={settings} span={0.9} />
        <button
          type="button"
          ref={track}
          onClick={run}
          className="relative flex h-16 w-full items-center rounded-2xl bg-secondary px-1.5 text-sm text-muted-foreground sn-focus"
          style={{ justifyContent: atEnd ? 'flex-end' : 'flex-start' }}
        >
          <span ref={runner} className="size-13 rounded-xl bg-foreground" />
          <span className="absolute inset-0 grid place-items-center">Press to send it across</span>
        </button>
      </div>
    </div>
  );
}

const PERIODS = ['Day', 'Week', 'Month', 'Year'];

function ScrubTabs() {
  const [index, setIndex] = useState(0);
  return (
    <FrameScrubber label="the tabs" onPlay={() => setIndex((current) => (current === 0 ? 2 : 0))} length={450}>
      <SegmentedControl aria-label="Period" value={PERIODS[index] ?? null} size="lg">
        {PERIODS.map((period) => (
          <SegmentedControlItem key={period} value={period}>
            {period}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </FrameScrubber>
  );
}

export default function MotionPage() {
  return (
    <main id="content" className="mx-auto max-w-[96rem] px-3 pt-12 sm:px-5 lg:pt-20">
      <header className="grid gap-5 px-2 pb-12 sm:px-3">
        <h1 className="max-w-4xl text-5xl font-semibold tracking-tight sm:text-6xl">Nothing moves that nobody moved</h1>
        <p className="max-w-2xl text-lg text-pretty text-muted-foreground">
          A part answers the moment you press it, comes loose, travels and settles. That is all. It runs on springs the browser plays by itself, so there
          is no animation library to install.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <SpeedControl />
          <p className="text-sm text-muted-foreground">Changes the speed of everything on this site.</p>
        </div>
      </header>

      <section aria-labelledby="look-inside" className="grid gap-6">
        <div className="grid gap-2 px-2 sm:px-3">
          <h2 id="look-inside" className="text-3xl font-semibold tracking-tight">
            Look inside a movement
          </h2>
          <p className="max-w-2xl text-pretty text-muted-foreground">
            Drag the slider. The filled piece leaves with its front edge first and the back catches up. Watch the letters: they change colour exactly where the
            edge is.
          </p>
        </div>
        <div className="page-piece rounded-3xl p-6 sm:p-10">
          <ScrubTabs />
        </div>
      </section>

      <section aria-labelledby="springs" className="mt-24 grid gap-6">
        <div className="grid gap-2 px-2 sm:px-3">
          <h2 id="springs" className="text-3xl font-semibold tracking-tight">
            Five springs
          </h2>
          <p className="max-w-2xl text-pretty text-muted-foreground">
            Every movement uses one of these. Each is one CSS variable with a time and a curve in it. Bend one, and copy it if you like yours better.
          </p>
        </div>
        <SpringLab />
      </section>

      <section aria-labelledby="kit" className="mt-24 grid gap-6">
        <div className="grid gap-2 px-2 sm:px-3">
          <h2 id="kit" className="text-3xl font-semibold tracking-tight">
            Parts that move, for your own components
          </h2>
          <p className="max-w-2xl text-pretty text-muted-foreground">Our components are built from these. They work just as well in yours.</p>
        </div>
        <ul className="grid page-cut overflow-clip rounded-3xl md:grid-cols-2 xl:grid-cols-3">
          {KIT.map(({ name, title, text }) => (
            <li key={name} className="page-piece grid grid-rows-[1fr_auto] gap-8 p-6 sm:p-8">
              <div className="flex min-h-28 min-w-0 items-center justify-center">
                <LiveExample component={name} id="basic" />
              </div>
              <div className="grid gap-1">
                <h3 className="font-semibold">
                  <Link to={`/components/${name}`} className="rounded-sm underline-offset-4 sn-focus hover:underline">
                    {title}
                  </Link>
                </h3>
                <p className="text-sm text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="calm" className="mt-24 grid gap-6 px-2 sm:px-3 lg:grid-cols-[1fr_2fr]">
        <h2 id="calm" className="text-3xl font-semibold tracking-tight">
          Quick when it matters
        </h2>
        <dl className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
          {[
            ['Typing never animates', 'Neither do the things you do a hundred times a day.'],
            ['The keyboard does not wait', 'A menu opened with a key is there at once, and highlights jump.'],
            ['You can change your mind', 'Halfway through, a movement turns around from where it is, at the speed it had.'],
            ['Less motion is respected', 'For people who ask for it, things stop travelling. Fades and colours stay, because they explain what changed.'],
          ].map(([term, detail]) => (
            <div key={term} className="grid content-start gap-1">
              <dt className="font-semibold">{term}</dt>
              <dd className="text-pretty text-muted-foreground">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
