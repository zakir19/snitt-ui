import { PauseIcon, PlayIcon, RotateCcwIcon, Volume2Icon, VolumeXIcon } from 'lucide-react';
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { useInView } from '@snitt-ui/react/hooks/use-in-view';
import { useMediaQuery } from '@snitt-ui/react/hooks/use-media-query';
import modern from './film/film-av1.mp4';
import small from './film/film-small.mp4';
import common from './film/film.mp4';
import still from './film/still.webp';
import thumb from './film/thumb.webp';
import { Head } from './head.tsx';

const LENGTH = 39.67;
/** The moment of the still. By itself the film starts here, so the picture that was there begins to move. */
const STILL = 1.5;
/** Where the film changes, in seconds. */
const PARTS = [
  { title: 'One block', from: 0 },
  { title: 'The mark', from: 10.27 },
  { title: 'A shop, used', from: 15.87 },
  { title: 'An agent', from: 23.33 },
  { title: 'All 164', from: 28.93 },
  { title: 'Yours', from: 32.67 },
].map((part, index, all) => ({ ...part, to: all[index + 1]?.from ?? LENGTH }));

const clock = (seconds: number): string => `0:${String(Math.floor(seconds)).padStart(2, '0')}`;
const WATCH = 'snitt:watch';

/** In the hero. Without a script it is a link to the film. */
export function WatchLink() {
  const watch = (event: MouseEvent): void => {
    event.preventDefault();
    // At once, because a browser only allows sound while it still knows about the press.
    dispatchEvent(new Event(WATCH));
  };
  return (
    <a href="#film" className="hm-command hm-watch" onClick={watch}>
      <img src={thumb} alt="" width={54} height={37} />
      Watch the film, 40 seconds
    </a>
  );
}

/**
 * The launch film. It has the colour of the page and no edge, so its white scenes happen on
 * the page itself. The bar below is one block, cut where the film changes.
 */
export function Film() {
  const screen = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const isNear = useInView(screen, { margin: '80% 0px', once: true });
  const isSeen = useInView(screen, { amount: 0.35 });
  const isCalm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isOver, setIsOver] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [part, setPart] = useState(0);
  /** Somebody stopped it, so it does not start again by itself. */
  const wasStopped = useRef(false);
  const wasHeard = useRef(false);

  const play = (from?: number): void => {
    const film = video.current;
    if (!film) return;
    if (from !== undefined) film.currentTime = from;
    wasStopped.current = false;
    // A browser may say no. Then the still stays, and the button to play it.
    film.play().catch(() => undefined);
  };
  const toggle = (): void => {
    if (!isPlaying) play(isOver ? 0 : undefined);
    else {
      wasStopped.current = true;
      video.current?.pause();
    }
  };
  const toggleSound = (): void => {
    const film = video.current;
    if (!film) return;
    film.muted = !isMuted;
    setIsMuted(film.muted);
    if (film.muted) return;
    // They have not heard how it begins.
    play(wasHeard.current ? undefined : 0);
    wasHeard.current = true;
  };

  // It plays without sound while somebody sees it, and rests when they are elsewhere.
  useEffect(() => {
    const film = video.current;
    if (!film) return;
    if (!isSeen) {
      film.pause();
      return;
    }
    const isSaving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (isCalm || isSaving || wasStopped.current || film.ended) return;
    if (film.currentTime === 0) film.currentTime = STILL;
    film.play().catch(() => undefined);
  }, [isSeen, isCalm]);

  useEffect(() => {
    const watch = (): void => {
      const film = video.current;
      if (!film) return;
      film.muted = false;
      setIsMuted(false);
      wasHeard.current = true;
      film.currentTime = 0;
      wasStopped.current = false;
      film.play().catch(() => undefined);
      screen.current?.scrollIntoView({ block: 'center', behavior: isCalm ? 'instant' : 'smooth' });
      bar.current?.querySelector('button')?.focus({ preventScroll: true });
    };
    addEventListener(WATCH, watch);
    return () => removeEventListener(WATCH, watch);
  }, [isCalm]);

  // The edge between ink and grey is where the film is. It moves on every frame, so it does not go through React.
  useEffect(() => {
    const film = video.current;
    if (!film) return;
    const show = (): void => {
      const now = film.currentTime;
      const buttons = bar.current?.querySelectorAll<HTMLElement>('.hm-film-part');
      PARTS.forEach(({ from, to }, index) => buttons?.[index]?.style.setProperty('--done', `${Math.min(1, Math.max(0, (now - from) / (to - from))) * 100}%`));
      setPart(Math.max(0, PARTS.findLastIndex(({ from }) => now >= from - 0.02)));
    };
    if (!isPlaying) {
      film.addEventListener('seeked', show);
      return () => film.removeEventListener('seeked', show);
    }
    let frame = requestAnimationFrame(function next() {
      show();
      frame = requestAnimationFrame(next);
    });
    return () => cancelAnimationFrame(frame);
  }, [isPlaying]);

  const PlayMark = isPlaying ? PauseIcon : isOver ? RotateCcwIcon : PlayIcon;
  const SoundMark = isMuted ? VolumeXIcon : Volume2Icon;
  return (
    <section className="hm-film" data-tone="light" aria-labelledby="film">
      <div className="hm-wide">
        <Head id="film" title="Forty seconds, cut from one block">
          The shop and the chat in it are the real components, running. Press a part below the film to go there.
        </Head>
      </div>
      <div className="hm-film-wide">
        <div ref={screen} className="hm-film-screen">
          <img src={still} alt="" width={1600} height={900} loading="lazy" decoding="async" />
          <video
            ref={video}
            data-on={hasStarted || undefined}
            muted
            playsInline
            preload={isNear ? 'auto' : 'none'}
            width={1920}
            height={1080}
            aria-label="The launch film"
            aria-describedby="film-words"
            onPlaying={() => setHasStarted(true)}
            onPlay={() => {
              setIsPlaying(true);
              setIsOver(false);
            }}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsOver(true)}
          >
            <source src={small} type="video/mp4" media="(max-width: 680px)" />
            <source src={modern} type='video/mp4; codecs="av01.0.09M.10"' />
            <source src={common} type="video/mp4" />
          </video>
        </div>
        <p id="film-words" className="sr-only">
          A thick blue block is cut into a button, a choice, a list, a calendar and a chart. One more cut makes the mark of Snitt, which is then shown cut from
          butter, wood, wool, cheese and other things. A hand uses a small shop and changes its colour. Somebody asks an agent whether a jacket can ship today,
          and it asks before it sends an email. All 164 components fold back into one block. There is music, and nobody speaks.
        </p>
        <div ref={bar} className="hm-film-bar" role="group" aria-label="The film">
          <button type="button" className="hm-film-play" aria-label={isPlaying ? 'Pause' : isOver ? 'Play again' : 'Play'} onClick={toggle}>
            <PlayMark aria-hidden="true" className="size-5" />
          </button>
          <button type="button" className="hm-film-sound" onClick={toggleSound}>
            <SoundMark aria-hidden="true" className="size-4" />
            {isMuted ? 'Watch with sound' : 'Turn the sound off'}
          </button>
          {PARTS.map(({ title, from, to }, index) => (
            <button
              key={title}
              type="button"
              className="hm-film-part"
              aria-current={index === part ? 'true' : undefined}
              style={{ '--long': to - from } as CSSProperties}
              onClick={() => play(from)}
            >
              <span>
                {title} <span className="hm-film-time">{clock(from)}</span>
              </span>
              {/* The same words in white on ink, as far as the film has come. */}
              <span className="hm-film-done" aria-hidden="true">
                {title} <span className="hm-film-time">{clock(from)}</span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
