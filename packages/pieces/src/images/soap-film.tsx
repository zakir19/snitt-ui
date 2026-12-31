'use client';

import { useRef, useState, type ComponentProps, type MouseEvent, type ReactNode } from 'react';
import { Canvas, type Painting } from '../kit/canvas.tsx';
import { spotOn } from '../kit/pointer.ts';
import { createRandom } from '../kit/random.ts';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

/** Room around the picture for what flies off it. */
const AROUND = 12;
const SECONDS = 0.72;
const random = createRandom(5);

const css = `
.sp-soap-film{display:grid;gap:10px;justify-items:center;width:min(100% - ${AROUND * 2}px,300px)}
.sp-soap-film-button{position:relative;display:block;width:100%;aspect-ratio:4/5;border-radius:16px;isolation:isolate;transition:scale var(--sp-press)}
.sp-soap-film-button:active{scale:.985}
.sp-soap-film-layer{position:absolute;inset:0;border-radius:16px;overflow:hidden}
.sp-soap-film-layer>*{width:100%;height:100%}
.sp-soap-film-top::after{content:'';position:absolute;inset:-40%;background:repeating-linear-gradient(115deg,transparent 0 40px,#7ff0ff 62px,#ff9bd8 80px,#fff08a 98px,transparent 122px 170px);mix-blend-mode:soft-light;opacity:.75;animation:sp-soap-film-swim 9s ease-in-out infinite alternate}
.sp-soap-film-top{box-shadow:inset 0 0 0 1.5px rgb(255 255 255/.7)}
.sp-soap-film-air{position:absolute;inset:-${AROUND}px;pointer-events:none}
.sp-soap-film-caption{font-size:14px;color:var(--sp-ink);text-align:center}
@keyframes sp-soap-film-swim{to{translate:14% 8%;rotate:12deg}}
@media (prefers-reduced-motion:reduce){.sp-soap-film-top::after{animation:none}.sp-soap-film-button{transition:none}}
@media (forced-colors:active){.sp-soap-film-button{border:1px solid ButtonText}}
`;

interface Drop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
}

interface Burst {
  x: number;
  y: number;
  age: number;
  open: boolean;
  drops: Drop[];
}

export interface SoapFilmProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The pictures, in turn. Each should fill a box four wide and five high. */
  pictures: readonly { name: string; picture: ReactNode }[];
  /** Name of the button. */
  label?: string;
}

/** Pictures stretched like soap film. Click one and it bursts from that point, with the next one behind it. */
export function SoapFilm({ pictures, label = 'Burst to the next picture', className, ...props }: SoapFilmProps) {
  const [index, setIndex] = useState(0);
  const top = useRef<HTMLSpanElement>(null);
  const burst = useRef<Burst | null>(null);
  const wake = useRef<(() => void) | null>(null);
  const current = index % pictures.length;
  const next = (index + 1) % pictures.length;

  const pop = (event: MouseEvent<HTMLButtonElement>): void => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setIndex((value) => value + 1);
      animate(event.currentTarget, { opacity: [0.3, 1] });
      return;
    }
    // A second click does not wait: the film that is opening is gone, and the next one bursts.
    if (burst.current && !burst.current.open) setIndex((value) => value + 1);
    const button = event.currentTarget;
    // A key has no place of its own, so the film tears where a face would be.
    const spot = event.detail === 0 ? { x: button.offsetWidth * 0.5, y: button.offsetHeight * 0.4 } : spotOn(button, event);
    burst.current = { ...spot, age: 0, open: false, drops: [] };
    wake.current?.();
  };

  const draw = ({ context, width, height, delta, palette }: Painting<undefined>): boolean => {
    const film = burst.current;
    if (!film) return false;
    const w = width - AROUND * 2;
    const h = height - AROUND * 2;
    const far = Math.hypot(Math.max(film.x, w - film.x), Math.max(film.y, h - film.y));
    const before = film.age;
    film.age += delta;
    context.translate(AROUND, AROUND);
    if (!film.open) {
      const share = Math.min(1, film.age / SECONDS);
      const radius = 6 + far * share ** 1.25;
      const hole = `radial-gradient(circle at ${film.x.toFixed(1)}px ${film.y.toFixed(1)}px,#0000 ${radius.toFixed(1)}px,#000 ${(radius + 1).toFixed(1)}px)`;
      if (top.current) top.current.style.maskImage = hole;
      // Droplets break off the rim as it runs.
      const flung = before === 0 ? 22 : Math.round(delta * 130);
      for (let count = 0; count < flung; count += 1) {
        const angle = random() * Math.PI * 2;
        const x = film.x + Math.cos(angle) * (radius + 8);
        const y = film.y + Math.sin(angle) * (radius + 8);
        if (x < 0 || y < 0 || x > w || y > h) continue;
        // Faster than the rim, so they fly ahead of it and not into the hole.
        const speed = (far / SECONDS) * (1 + random() * 0.8);
        film.drops.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40, size: 1.2 + random() ** 2 * 3.2, life: 0.35 + random() * 0.5 });
      }

      context.save();
      context.beginPath();
      context.roundRect(0, 0, w, h, 16);
      context.clip();
      const colours = context.createConicGradient(film.age * 5, film.x, film.y);
      ['#ffffff', '#8fe6ff', '#ffffff', '#ffb0e0', '#fff3a0', '#ffffff'].forEach((colour, at) => colours.addColorStop(at / 5, colour));
      // The film gathers into its rim, so the rim grows fatter as the hole grows.
      const thick = 3 + radius * 0.035;
      context.shadowColor = 'rgb(0 0 0/.35)';
      context.shadowBlur = 10;
      context.strokeStyle = colours;
      context.fillStyle = colours;
      context.lineWidth = thick;
      context.beginPath();
      context.arc(film.x, film.y, radius + thick / 2, 0, Math.PI * 2);
      context.stroke();
      for (let bead = 0; bead < 22; bead += 1) {
        const angle = (bead / 22) * Math.PI * 2 + Math.sin(bead * 7) * 0.12;
        context.beginPath();
        context.arc(film.x + Math.cos(angle) * (radius + thick), film.y + Math.sin(angle) * (radius + thick), thick * (0.35 + 0.3 * Math.abs(Math.sin(bead * 3.7 + film.age * 30))), 0, Math.PI * 2);
        context.fill();
      }
      context.restore();
      if (share === 1) {
        film.open = true;
        setIndex((value) => value + 1);
      }
    }
    film.drops = film.drops.filter((drop) => (drop.life -= delta) > 0);
    for (const drop of film.drops) {
      drop.vy += 620 * delta;
      drop.x += drop.vx * delta;
      drop.y += drop.vy * delta;
      context.globalAlpha = Math.min(1, drop.life * 4);
      context.fillStyle = palette.water!;
      context.strokeStyle = 'rgb(20 70 120/.55)';
      context.lineWidth = 1;
      context.beginPath();
      context.arc(drop.x, drop.y, drop.size, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.fillStyle = '#fff';
      context.beginPath();
      context.arc(drop.x - drop.size * 0.3, drop.y - drop.size * 0.3, drop.size * 0.35, 0, Math.PI * 2);
      context.fill();
    }
    if (film.open && !film.drops.length) burst.current = null;
    return burst.current !== null;
  };

  return (
    <>
      <Style name="soap-film">{css}</Style>
      <div {...props} className={classes('sp sp-soap-film', className)}>
        <button type="button" className="sp-soap-film-button" aria-label={label} onClick={pop} dir="ltr">
          <span className="sp-soap-film-layer" key={`under-${next}`} inert>
            {pictures[next]?.picture}
          </span>
          <span className="sp-soap-film-layer sp-soap-film-top" key={`top-${index}`} ref={top} inert>
            {pictures[current]?.picture}
          </span>
          <span className="sp-soap-film-air">
            <Canvas draw={draw} wakeRef={wake} palette={{ water: 'light-dark(#e8f6ff, #e8f6ff)' }} />
          </span>
        </button>
        <p className="sp-soap-film-caption" role="status">
          {pictures[current]?.name}
        </p>
      </div>
    </>
  );
}
