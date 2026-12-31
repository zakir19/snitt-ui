import type { PieceMeta } from '../kit/meta.ts';
import { SectionCut } from './section-cut.tsx';

export const meta: PieceMeta = {
  title: 'Section cut',
  summary: 'Days against hours are drawn as a height map, and section lines you drag across it raise the profile of that day and hour beside it.',
  play: 'drag',
  mood: 'quiet',
  tags: ['chart', 'heatmap', 'contour', 'map', 'drag'],
  height: 420,
};

const rows = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const columns = ['08', '09', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19'];
const values = [
  [4, 9, 14, 18, 31, 27, 16, 15, 19, 28, 22, 9],
  [5, 11, 15, 20, 34, 30, 18, 14, 21, 33, 26, 11],
  [6, 10, 17, 24, 39, 33, 21, 19, 24, 36, 29, 12],
  [7, 12, 18, 25, 41, 36, 24, 23, 31, 47, 40, 21],
  [8, 14, 22, 30, 46, 44, 35, 39, 52, 68, 55, 30],
  [12, 28, 49, 71, 84, 92, 88, 76, 63, 48, 27, 13],
  [3, 8, 22, 39, 53, 61, 57, 44, 30, 17, 8, 3],
];

export default function Demo() {
  return <SectionCut label="Visitors in the Uppsala shop by day and hour" rows={rows} columns={columns} values={values} unit="visitors" />;
}
