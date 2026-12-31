import type { PieceMeta } from '../kit/meta.ts';
import { TentCardTabs } from './tent-card-tabs.tsx';

export const meta: PieceMeta = {
  title: 'Tent card tabs',
  summary: 'Tabs are folded place cards lying almost flat. The one you choose stands up with its shaded back behind it, while the last one tips over again.',
  play: 'click',
  mood: 'quiet',
  film: ['click:css=.sp-tent-card-tabs-tab:nth-child(3)'],
  tags: ['tabs', 'cards', 'paper', '3d', 'navigation'],
  height: 230,
};

const tabs = [
  { name: 'Wash', content: 'Cold water and a soft brush. Never the machine: it takes the wax out.' },
  { name: 'Wax', content: 'Once a year, on a warm day. A tin lasts for four coats.' },
  { name: 'Repair', content: 'Send it to Umeå. Most things are back within ten days.' },
];

export default function Demo() {
  return <TentCardTabs label="How to look after it" tabs={tabs} />;
}
