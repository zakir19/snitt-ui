import { Splice } from '@snitt-ui/react/splice';

const answers = [
  {
    id: 'short',
    name: 'Fast model',
    pieces: [
      { id: 's1', text: 'Wash it at 30 degrees with the zips closed.' },
      { id: 's2', text: 'No fabric softener: it blocks the membrane.' },
    ],
  },
  {
    id: 'long',
    name: 'Careful model',
    pieces: [
      { id: 'l1', text: 'Close all zips and wash it alone at 30 degrees, with a detergent for rainwear.' },
      { id: 'l2', text: 'Dry it on low for 20 minutes. The heat brings back what keeps the rain off.' },
      { id: 'l3', text: 'If water no longer beads, spray it once it is dry.' },
    ],
  },
];

export default function SpliceFree() {
  return <Splice answers={answers} />;
}
