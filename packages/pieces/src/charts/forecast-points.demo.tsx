import type { PieceMeta } from '../kit/meta.ts';
import { ForecastPoints } from './forecast-points.tsx';

export const meta: PieceMeta = {
  title: 'Forecast points',
  summary: 'History runs as a railway to a junction, and throwing a lever switches the points so a wagon runs out along the chosen scenario.',
  play: 'click',
  mood: 'loud',
  tags: ['chart', 'forecast', 'scenario', 'railway', 'line'],
  height: 370,
};

const history = [
  { name: 'Jan', value: 1180 },
  { name: 'Feb', value: 1060 },
  { name: 'Mar', value: 1240 },
  { name: 'Apr', value: 1330 },
  { name: 'May', value: 1290 },
  { name: 'Jun', value: 1420 },
];

const scenarios = [
  { name: 'Low', values: [1370, 1280, 1230, 1190, 1150] },
  { name: 'Likely', values: [1470, 1500, 1580, 1640, 1720] },
  { name: 'High', values: [1580, 1760, 1920, 2110, 2280] },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 520 }}>
      <ForecastPoints label="Orders per month with three forecasts to November" history={history} ahead={['Jul', 'Aug', 'Sep', 'Oct', 'Nov']} scenarios={scenarios} unit="orders" />
    </div>
  );
}
