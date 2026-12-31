import { useState } from 'react';
import { createHoverCardHandle, HoverCard, HoverCardContent, HoverCardTrigger } from '@snitt-ui/react/hover-card';

const products = [
  { id: 'shell', name: 'Fjäll shell', price: '1 895 kr', about: 'Waterproof jacket. 34 in stock.' },
  {
    id: 'base',
    name: 'Merino base',
    price: '649 kr',
    about: 'Warm layer in merino wool. Sizes XS to XXL, 112 in stock, and a new delivery on Friday.',
  },
  { id: 'socks', name: 'Wool socks', price: '189 kr', about: 'Two pairs. 6 left.' },
];

export default function HoverCardTravel() {
  const [handle] = useState(() => createHoverCardHandle<(typeof products)[number]>());
  return (
    <div className="flex flex-wrap justify-center gap-6 text-sm">
      {products.map((product) => (
        <HoverCardTrigger key={product.id} handle={handle} payload={product} href={`#${product.id}`} delay={300}>
          {product.name}
        </HoverCardTrigger>
      ))}
      <HoverCard handle={handle}>
        {({ payload }) => (
          <HoverCardContent className="w-60">
            <p className="font-semibold">{payload?.name}</p>
            <p className="tabular-nums text-muted-foreground">{payload?.price}</p>
            <p className="mt-2">{payload?.about}</p>
          </HoverCardContent>
        )}
      </HoverCard>
    </div>
  );
}
