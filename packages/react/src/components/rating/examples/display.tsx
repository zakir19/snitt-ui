import { Rating } from '@snitt-ui/react/rating';

const products = [
  { name: 'Fjäll shell jacket', score: 4.6, reviews: 218 },
  { name: 'Merino base layer', score: 3.5, reviews: 64 },
  { name: 'Trail gaiters', score: 0, reviews: 0 },
];

export default function RatingDisplay() {
  return (
    <ul className="m-0 grid list-none gap-3 p-0">
      {products.map((product) => (
        <li key={product.name} className="grid gap-1">
          <span className="text-sm font-medium">{product.name}</span>
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            <Rating readOnly size="sm" value={product.score} />
            {product.reviews ? `${product.score} (${product.reviews} reviews)` : 'No reviews yet'}
          </span>
        </li>
      ))}
    </ul>
  );
}
