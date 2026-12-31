import { restTime, springAt, type SpringSettings } from '@snitt-ui/react/lib/motion';

const WIDTH = 240;
const HEIGHT = 120;
/** Room above the goal for the part that goes past it. */
const TOP = 28;

/** What a spring does over time: from its start at the bottom to its goal, the dashed line. */
export function SpringCurve({ settings, span = 0.6 }: { settings: SpringSettings; span?: number }) {
  const steps = 60;
  const points = Array.from({ length: steps + 1 }, (_, step) => {
    const time = (step / steps) * span;
    const { position } = springAt(time, settings);
    return `${((step / steps) * WIDTH).toFixed(1)},${(HEIGHT - position * (HEIGHT - TOP)).toFixed(1)}`;
  });
  const rest = Math.min(1, restTime(settings) / span) * WIDTH;
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT + 2}`} aria-hidden="true" className="w-full overflow-visible">
      <line x1="0" x2={WIDTH} y1={TOP} y2={TOP} className="stroke-border" strokeWidth="1" strokeDasharray="4 4" />
      <polyline points={points.join(' ')} fill="none" className="stroke-primary-edge" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={rest} cy={TOP} r="4" className="fill-foreground" />
    </svg>
  );
}
