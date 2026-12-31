import { DiffView } from '@snitt-ui/react/diff-view';

const before = `{
  "name": "Fjäll shell jacket",
  "price": 2480,
  "currency": "SEK",
  "sizes": ["S", "M", "L"],
  "colours": ["Moss", "Slate"],
  "inStock": true
}
`;

const after = `{
  "name": "Fjäll shell jacket",
  "price": 2290,
  "currency": "SEK",
  "sizes": ["XS", "S", "M", "L", "XL"],
  "colours": ["Moss", "Slate"],
  "waterproof": "20 000 mm",
  "inStock": true
}
`;

export default function DiffViewSplit() {
  return <DiffView className="max-w-3xl" defaultView="split" filename="shell-jacket.json" original={before} modified={after} />;
}
