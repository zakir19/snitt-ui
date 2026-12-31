import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Avatar } from '@snitt-ui/react/avatar';
import { Button } from '@snitt-ui/react/button';
import { useInView } from '@snitt-ui/react/hooks/use-in-view';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import { useMediaQuery } from '@snitt-ui/react/hooks/use-media-query';
import { Switch } from '@snitt-ui/react/switch';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { useSpeed } from '../lib/slow-motion.ts';
import { SpeedControl } from '../ui/speed-control.tsx';
import { Head } from './head.tsx';

/** Calls `beat` again and again while the act is on, at the speed somebody chose. */
function useBeat(isOn: boolean, times: number[], beat: (index: number) => void): void {
  const speed = useSpeed();
  const latest = useRef(beat);
  useEffect(() => {
    latest.current = beat;
  });
  const plan = times.join();
  useEffect(() => {
    if (!isOn) return;
    const pauses = plan.split(',').map(Number);
    let index = 0;
    let timer = 0;
    const next = (): void => {
      timer = window.setTimeout(() => {
        latest.current(index);
        index += 1;
        next();
      }, pauses[index % pauses.length]! / speed);
    };
    next();
    return () => clearTimeout(timer);
  }, [isOn, plan, speed]);
}

const SIZES = ['Day', 'Week', 'Month', 'Year'];

function Loose({ isOn }: { isOn: boolean }) {
  const [value, setValue] = useState('Week');
  useBeat(isOn, [900, 1100, 1100, 1300], (index) => setValue(['Year', 'Day', 'Month', 'Week'][index % 4]!));
  return (
    <div className="hm-large hm-large-loose">
      <SegmentedControl aria-label="Period" value={value} onValueChange={(next) => setValue(next as string)}>
        {SIZES.map((size) => (
          <SegmentedControlItem key={size} value={size}>
            {size}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  );
}

const STAFF = ['Maja Lindqvist', 'Aksel Berg', 'Noor Haddad', 'Jonas Ek', 'Elin Sjöberg', 'Omar Nyström'];

function Room({ isOn }: { isOn: boolean }) {
  const list = useListMotion<HTMLUListElement>();
  const [names, setNames] = useState(STAFF.slice(0, 4));
  const add = (): void => setNames((now) => [STAFF.find((name) => !now.includes(name)) ?? STAFF[0]!, ...now].slice(0, 5));
  const remove = (name: string): void => setNames((now) => now.filter((other) => other !== name));
  useBeat(isOn, [900, 1200, 1300], (index) => {
    if (index % 3 === 0) setNames((now) => (now.length > 4 ? now : [STAFF.find((name) => !now.includes(name))!, ...now]));
    else if (index % 3 === 1) setNames((now) => (now.length > 3 ? now.filter((_, place) => place !== 2) : now));
    else setNames((now) => [...now.slice(1), now[0]!]);
  });
  return (
    <div className="hm-room grid w-full max-w-xl gap-4">
      <ul ref={list} className="relative grid h-82 content-start gap-0.5">
        {names.map((name) => (
          <li key={name} className="hm-row flex h-16 items-center gap-4 bg-block px-4">
            <Avatar name={name} />
            <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
            <Button variant="outline" size="sm" aria-label={`Remove ${name}`} onClick={() => remove(name)}>
              Remove
            </Button>
          </li>
        ))}
      </ul>
      <Button variant="secondary" className="justify-self-start" disabled={names.length > 4} focusableWhenDisabled onClick={add}>
        Add someone
      </Button>
    </div>
  );
}

function Mind({ isOn }: { isOn: boolean }) {
  const [isChecked, setIsChecked] = useState(false);
  // On, and back before it has arrived. Then on for good.
  useBeat(isOn, [900, 110, 1100, 1500], (index) => setIsChecked(index % 2 === 0));
  return (
    <div className="hm-large hm-large-mind">
      <Switch aria-label="Tell me about new orders" checked={isChecked} onCheckedChange={setIsChecked} />
    </div>
  );
}

const ACTS = [
  { title: 'It comes loose', text: 'What you pick rounds off and slides over. The words change colour exactly at its edge.', Act: Loose, time: 7000 },
  { title: 'The others make room', text: 'Add someone, remove someone, and every neighbour travels to its new place.', Act: Room, time: 7600 },
  { title: 'It can change its mind', text: 'Press again halfway. It turns round from where it is, at the speed it had.', Act: Mind, time: 6400 },
];

/** Three things about how it moves, one after the other, then it waits for you. */
export function Touch() {
  const stage = useRef<HTMLDivElement>(null);
  const isNear = useInView(stage, { amount: 0.4 });
  const speed = useSpeed();
  const [act, setAct] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const isCalm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const isRunning = isNear && isPlaying && !isCalm;

  // The moment somebody uses the stage it is theirs.
  useEffect(() => {
    const box = stage.current;
    if (!box) return;
    const take = (): void => setIsPlaying(false);
    box.addEventListener('pointerdown', take);
    box.addEventListener('keydown', take);
    return () => {
      box.removeEventListener('pointerdown', take);
      box.removeEventListener('keydown', take);
    };
  }, []);
  useEffect(() => {
    if (!isRunning) return;
    const timer = setTimeout(() => {
      // Once through, and then it is quiet.
      if (act === ACTS.length - 1) setIsPlaying(false);
      else setAct(act + 1);
    }, ACTS[act]!.time / speed);
    return () => clearTimeout(timer);
  }, [act, isRunning, speed]);

  return (
    <section className="hm-section hm-touch" data-tone="light" aria-labelledby="touch">
      <div className="hm-wide">
        <Head id="touch" title="It moves because you did">
          Parts answer while your finger is still down, then travel on a spring. Nothing waits for an animation to end, and there is no animation library to
          install.
        </Head>
        <div ref={stage} className="hm-stage">
          <div className="hm-tools">
            <div className="hm-tool">
              <span className="hm-lights" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="hm-place">{ACTS[act]!.title}</span>
            </div>
            <div className="hm-tool">
              <SpeedControl size="sm" />
            </div>
          </div>
          {ACTS.map(({ title, Act }, index) => (
            <div key={title} className="hm-act" data-on={index === act || undefined} inert={index !== act}>
              <Act isOn={isRunning && index === act} />
            </div>
          ))}
        </div>
        <div className="hm-captions" role="group" aria-label="What to look at">
          {ACTS.map(({ title, text, time }, index) => (
            <button
              key={title}
              type="button"
              aria-pressed={index === act}
              data-running={(isRunning && index === act) || undefined}
              style={{ '--time': `${time / speed}ms` } as CSSProperties}
              onClick={() => {
                setAct(index);
                setIsPlaying(true);
              }}
            >
              <span className="hm-caption-title">{title}</span>
              <span>{text}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
