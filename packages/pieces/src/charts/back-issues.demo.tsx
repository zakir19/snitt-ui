import type { PieceMeta } from '../kit/meta.ts';
import { BackIssues } from './back-issues.tsx';

export const meta: PieceMeta = {
  title: 'Back issues',
  summary: 'Turn the date back and the chart shows what was believed that day, while later corrections rise off it as faint ghosts.',
  play: 'drag',
  mood: 'quiet',
  tags: ['chart', 'forecast', 'revision', 'history', 'newspaper'],
  height: 430,
};

const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const issues = [
  { date: '1 April', known: [210, 225, 252], forecast: [280, 305, 335, 350, 368, 400, 436, 470, 505] },
  { date: '1 June', known: [214, 232, 268, 255, 262], forecast: [282, 290, 305, 340, 370, 400, 430] },
  { date: '1 August', known: [214, 233, 270, 246, 241, 228, 236], forecast: [252, 290, 322, 352, 380] },
  { date: '1 October', known: [214, 233, 270, 246, 240, 220, 214, 238, 286], forecast: [330, 372, 396] },
  { date: '1 January', known: [214, 233, 270, 246, 240, 220, 214, 236, 292, 368, 452, 488], forecast: [] },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 500 }}>
      <BackIssues label="Jackets sold per month, as reported and forecast at the time" data={issues} steps={months} unit="jackets" />
    </div>
  );
}
