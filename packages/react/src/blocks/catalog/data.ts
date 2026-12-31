import type { Shape } from './garment.tsx';

export const COLOURS = [
  { id: 'moss', name: 'Moss', paint: 'darkolivegreen' },
  { id: 'rust', name: 'Rust', paint: 'sienna' },
  { id: 'night', name: 'Night', paint: 'darkslateblue' },
  { id: 'sand', name: 'Sand', paint: 'tan' },
  { id: 'slate', name: 'Slate', paint: 'slategray' },
];

export const SIZES = ['XS', 'S', 'M', 'L', 'XL'];
export const ONE_SIZE = 'One size';

export const CATEGORIES = [
  { id: 'all', name: 'All' },
  { id: 'jackets', name: 'Jackets' },
  { id: 'layers', name: 'Layers' },
  { id: 'trousers', name: 'Trousers' },
  { id: 'extras', name: 'Extras' },
];

export interface Product {
  id: string;
  name: string;
  shape: Shape;
  category: string;
  price: number;
  colours: string[];
  sizes: string[];
  isNew?: boolean;
}

const item = (
  id: string,
  name: string,
  shape: Shape,
  category: string,
  price: number,
  colours: string,
  sizes: string,
  isNew = false,
): Product => ({ id, name, shape, category, price, colours: colours.split(' '), sizes: sizes ? sizes.split(' ') : [ONE_SIZE], isNew });

/** Newest first. */
export const PRODUCTS: Product[] = [
  item('vest', 'Lodge vest', 'vest', 'jackets', 899, 'moss sand', 'S M L XL', true),
  item('cap', 'Five panel cap', 'cap', 'extras', 299, 'sand moss night', '', true),
  item('shell', 'Fjäll shell jacket', 'shell', 'jackets', 2799, 'moss rust night sand', 'XS S M L XL', true),
  item('hoodie', 'Merino hoodie', 'hoodie', 'layers', 1199, 'slate moss', 'XS S M L'),
  item('trail', 'Trail trousers', 'trousers', 'trousers', 1299, 'slate moss sand', 'S M L XL'),
  item('down', 'Ridge down jacket', 'down', 'jackets', 2499, 'night slate', 'S M L'),
  item('beanie', 'Ribbed wool beanie', 'beanie', 'extras', 249, 'rust moss night', ''),
  item('base', 'Wool base layer', 'base', 'layers', 649, 'slate night rust', 'XS S M L XL'),
  item('rain', 'Storsjön rain jacket', 'shell', 'jackets', 1499, 'rust slate sand', 'XS S M'),
  item('socks', 'Merino socks', 'socks', 'extras', 179, 'slate rust', ''),
  item('fleece', 'Grid fleece', 'fleece', 'layers', 899, 'rust moss sand', 'S M L XL'),
  item('over', 'Shell over trousers', 'trousers', 'trousers', 1599, 'night slate', 'XS S M L XL'),
  item('gloves', 'Liner gloves', 'gloves', 'extras', 229, 'night slate', ''),
  item('mittens', 'Insulated mittens', 'mittens', 'extras', 449, 'moss sand', ''),
];

export const PRICES: [number, number] = [0, 3000];

export interface Filters {
  price: [number, number];
  colours: string[];
  sizes: string[];
}

export const NO_FILTERS: Filters = { price: PRICES, colours: [], sizes: [] };

export const colourOf = (id: string) => COLOURS.find((colour) => colour.id === id)!;

export function matches(product: Product, category: string, filters: Filters): boolean {
  return (
    (category === 'all' || product.category === category) &&
    product.price >= filters.price[0] &&
    product.price <= filters.price[1] &&
    (!filters.colours.length || product.colours.some((colour) => filters.colours.includes(colour))) &&
    (!filters.sizes.length || product.sizes.some((size) => filters.sizes.includes(size)))
  );
}
