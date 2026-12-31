'use client';

import { useState } from 'react';
import { Badge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@snitt-ui/react/popover';
import { colourOf, ONE_SIZE, type Product } from './data.ts';
import { Garment } from './garment.tsx';

interface CardProps {
  product: Product;
  /** The colour drawn: the first one that matches the filter. */
  colour: string;
  price: string;
  onAdd: (product: Product, colour: string, size: string) => void;
}

export function ProductCard({ product, colour, price, onAdd }: CardProps) {
  const [open, setOpen] = useState(false);
  const shown = colourOf(colour);
  const one = product.sizes[0] === ONE_SIZE;
  const add = (size: string): void => {
    setOpen(false);
    onAdd(product, colour, size);
  };

  return (
    <article className="flex h-full flex-col gap-3">
      <div className="relative grid aspect-[4/5] place-items-center overflow-clip rounded-xl bg-card p-[8%]">
        <Garment shape={product.shape} paint={shown.paint} className="size-full" />
        {product.isNew ? (
          <Badge variant="solid" className="absolute inset-s-2 top-2">
            New
          </Badge>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <div>
          <h3 className="text-sm leading-snug font-medium wrap-anywhere">{product.name}</h3>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <span aria-hidden="true" className="flex gap-1">
              {product.colours.map((id) => (
                <span key={id} className="size-2.5 rounded-full border border-transparent forced-color-adjust-none" style={{ backgroundColor: colourOf(id).paint }} />
              ))}
            </span>
            <span>
              {shown.name}
              <span className="sr-only">, comes in {product.colours.length} colours</span>
            </span>
          </p>
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold tabular-nums">{price}</p>
          {one ? (
            <Button variant="outline" size="sm" aria-label={`Add ${product.name}`} onClick={() => add(ONE_SIZE)}>
              Add
            </Button>
          ) : (
            <Popover open={open} onOpenChange={setOpen}>
              <PopoverTrigger render={<Button variant="outline" size="sm" aria-label={`Add ${product.name}`} />}>Add</PopoverTrigger>
              <PopoverContent align="end" className="w-60">
                <PopoverHeader>
                  <PopoverTitle>Choose a size</PopoverTitle>
                </PopoverHeader>
                <div className="sn-cut-x">
                  {product.sizes.map((size) => (
                    <Button key={size} variant="secondary" size="sm" className="min-w-0 flex-1 px-1" onClick={() => add(size)}>
                      {size}
                    </Button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>
      </div>
    </article>
  );
}
