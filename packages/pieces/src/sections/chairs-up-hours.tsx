import type { ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-chairs-up-hours{width:min(100%,470px);display:grid;gap:4px;font-size:15px}
.sp-chairs-up-hours h3{font-size:22px;letter-spacing:-.02em;font-weight:700;margin-bottom:6px}
.sp-chairs-up-hours li{display:grid;grid-template-columns:5.6em 1fr;align-items:center;gap:10px;padding:8px 12px;border-radius:12px;line-height:1.25}
.sp-chairs-up-hours li[data-today]{background:var(--sp-card);font-weight:650}
.sp-chairs-up-hours-hours{display:block;font-size:13px;font-weight:450;font-variant-numeric:tabular-nums}
.sp-chairs-up-hours [data-shut] .sp-chairs-up-hours-hours{color:var(--sp-quiet)}
.sp-chairs-up-hours svg{width:100%;max-width:300px;height:auto;overflow:visible}
.sp-chairs-up-hours-top{fill:var(--sp-ink)}
.sp-chairs-up-hours-chair{fill:none;stroke:var(--sp-ink);stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round;transform-box:view-box;transform-origin:var(--x) 20px}
.sp-chairs-up-hours-chair[data-up]{stroke:var(--sp-quiet);transform:translateY(-1.6px) scaleY(-1)}
.sp-chairs-up-hours [data-today] .sp-chairs-up-hours-chair:not([data-up]){stroke:var(--sp-tone-ink);animation:sp-chairs-up-hours-down 720ms cubic-bezier(.45,0,.6,1) calc(320ms + var(--i)*110ms) backwards}
@keyframes sp-chairs-up-hours-down{0%{transform:translateY(-1.6px) scaleY(-1)}38%{transform:translate(0,-15px) rotate(70deg) scaleY(-1)}72%{transform:translate(0,-7px) rotate(180deg) scale(-1,-1)}86%{transform:rotate(0) scaleY(1.06)}100%{transform:none}}
@media (prefers-reduced-motion:reduce){.sp-chairs-up-hours [data-today] .sp-chairs-up-hours-chair:not([data-up]){animation:none}}
@media (forced-colors:active){.sp-chairs-up-hours li[data-today]{border:1px solid}}
`;

export interface OpenDay {
  name: string;
  /** Hours of the day, such as [10, 18]. Leave it out for a closed day. */
  open?: readonly [from: number, to: number];
  /** The words for it, when "10 to 18" is not how you write it. */
  text?: string;
}

export interface ChairsUpHoursProps extends Omit<ComponentProps<'section'>, 'children'> {
  /** What stands above the days. */
  title: string;
  /** The week, in the order you want it. */
  days: readonly OpenDay[];
  /** The name of the day that is today. You decide, so that server and browser agree. */
  today?: string;
  /** What a closed day says. */
  closed?: string;
}

/** One table a day, with a chair for every hour. The ones past closing time stand upside down on it, as in any cafÃ©, and today's are taken down as you arrive. */
export function ChairsUpHours({ title, days, today, closed = 'Closed', className, ...props }: ChairsUpHoursProps) {
  const first = Math.min(...days.map(({ open }) => open?.[0] ?? 24));
  const last = Math.max(...days.map(({ open }) => open?.[1] ?? 0));
  const seats = Array.from({ length: last - first }, (_, index) => first + index);
  return (
    <>
      <Style name="chairs-up-hours">{css}</Style>
      <section {...props} className={classes('sp sp-chairs-up-hours', className)}>
        <h3>{title}</h3>
        <ul>
          {days.map(({ name, open, text }) => (
            <li key={name} data-today={name === today || undefined} data-shut={open ? undefined : ''}>
              <span>
                {name}
                <span className="sp-chairs-up-hours-hours">{open ? (text ?? `${open[0]} to ${open[1]}`) : closed}</span>
              </span>
              <svg viewBox={`0 0 ${seats.length * 18} 38`} aria-hidden="true">
                <rect className="sp-chairs-up-hours-top" y="19" width={seats.length * 18} height="2.4" rx="1.2" />
                {seats.map((hour, index) => {
                  const x = index * 18 + 9;
                  const isUp = !open || hour < open[0] || hour >= open[1];
                  return (
                    <path
                      key={hour}
                      className="sp-chairs-up-hours-chair"
                      data-up={isUp || undefined}
                      style={vars({ '--x': `${x}px`, '--i': index })}
                      // Its back, its seat, and two legs. Upside down the seat lies on the table.
                      d={`M${x - 4.5} 23v-0.5M${x - 4.5} 23.5v13M${x - 4.5} 30h9M${x + 4.5} 30v6.5`}
                    />
                  );
                })}
              </svg>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
