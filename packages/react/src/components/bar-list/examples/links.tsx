import { BarList } from '@snitt-ui/react/bar-list';

const pages = [
  { name: '/jackets/fjall-shell', value: 9120 },
  { name: '/sale', value: 7460 },
  { name: '/boots/sten-hiking-boots-for-long-autumn-walks-in-wet-terrain', value: 5315 },
  { name: '/guides/layering', value: 3980 },
  { name: '/base-layers', value: 2210 },
  { name: '/stores/uppsala', value: 1175 },
  { name: '/returns', value: 640 },
];

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-md">
      <h3 className="mb-2 px-2.5 text-sm font-medium">Most visited pages</h3>
      <BarList limit={4} data={pages.map((page) => ({ ...page, href: `#${page.name}` }))} />
    </div>
  );
}
