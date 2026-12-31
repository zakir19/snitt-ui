import { Link } from 'react-router';

/**
 * The library as a cutting pattern: the outline of each part, laid out on one
 * sheet. Point at one and it is cut out. Every one of them leads to its component.
 */

type Corners = [number, number, number, number];

/** A box with its own radius in each corner, from the top left and clockwise. */
function box(x: number, y: number, w: number, h: number, corners: number | Corners = 12): string {
  const [a, b, c, d] = typeof corners === 'number' ? [corners, corners, corners, corners] : corners;
  return `M${x + a} ${y}H${x + w - b}Q${x + w} ${y} ${x + w} ${y + b}V${y + h - c}Q${x + w} ${y + h} ${x + w - c} ${y + h}H${x + d}Q${x} ${y + h} ${x} ${y + h - d}V${y + a}Q${x} ${y} ${x + a} ${y}Z`;
}

const disc = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;

const row = (count: number, draw: (index: number) => string): string => Array.from({ length: count }, (_, index) => draw(index)).join('');

const SHAPES: { name: string; title: string; path: string }[] = [
  { name: 'button', title: 'Button', path: box(20, 0, 112, 40, 12) },
  { name: 'switch', title: 'Switch', path: box(156, 0, 70, 40, 20) + disc(206, 20, 14) },
  { name: 'checkbox', title: 'Checkbox', path: box(250, 0, 40, 40, 11) + 'M260 21l4-4 5 5 11-10 4 4-15 15Z' },
  { name: 'input-otp', title: 'One-time code', path: row(6, (index) => box(314 + index * 37, 0, 34, 40, index === 0 ? [11, 3, 3, 11] : index === 5 ? [3, 11, 11, 3] : 3)) },
  { name: 'calendar', title: 'Calendar', path: row(28, (index) => box(20 + (index % 7) * 26, 66 + Math.floor(index / 7) * 26, 21, 21, index === 10 ? 10.5 : 5)) + box(20, 172, 177, 22, 7) },
  { name: 'dialog', title: 'Dialog', path: box(222, 66, 314, 128, 20) + box(244, 88, 112, 12, 6) + box(244, 112, 232, 8, 4) + box(244, 130, 180, 8, 4) + box(376, 152, 62, 26, 8) + box(446, 152, 72, 26, 8) },
  { name: 'toggle-group', title: 'Toggle group', path: box(20, 220, 66, 40, [12, 4, 4, 12]) + box(90, 220, 72, 40, 20) + box(166, 220, 66, 40, [4, 12, 12, 4]) },
  { name: 'slider', title: 'Slider', path: box(262, 234, 92, 11, [5.5, 2, 2, 5.5]) + disc(374, 239.5, 15) + box(394, 234, 142, 11, [2, 5.5, 5.5, 2]) },
];

export function Pattern() {
  return (
    <svg viewBox="0 -14 556 292" role="group" aria-label="Some of the components, as a cutting pattern" className="hm-pattern">
      {SHAPES.map(({ name, title, path }) => (
        <Link key={name} to={`/components/${name}`} aria-label={title} className="hm-pattern-part">
          <title>{title}</title>
          <path d={path} fillRule="evenodd" className="hm-pattern-shape" />
          <path d={path} className="hm-pattern-reach" />
        </Link>
      ))}
    </svg>
  );
}

/** Three plates of one block, drawn from the side, with the cut between them. */
export function Plates() {
  const plate = (shift: number, corners: Corners, isLoose = false) => (
    <g transform={`translate(${shift} ${isLoose ? -16 : 0})`} className={isLoose ? 'hm-plate hm-plate-loose' : 'hm-plate'}>
      <path d={box(0, 0, 136, 150, corners)} transform="matrix(.86 -.34 0 1 0 62)" />
      <path d={box(0, 0, 136, 150, corners)} transform="matrix(.86 -.34 0 1 9 66)" className="hm-plate-back" />
    </g>
  );
  return (
    <svg viewBox="0 0 470 250" aria-hidden="true" className="hm-plates">
      {plate(302, [6, 30, 30, 6])}
      {plate(162, [44, 44, 44, 44], true)}
      {plate(22, [30, 6, 6, 30])}
      <path d="M150 238v-14M150 231h20M170 238v-14" className="hm-plate-measure" />
      <text x="182" y="236">
        2 px
      </text>
    </svg>
  );
}
