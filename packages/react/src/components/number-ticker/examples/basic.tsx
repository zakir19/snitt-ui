import { MinusIcon, PlusIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { NumberTicker } from '@snitt-ui/react/number-ticker';

export default function NumberTickerBasic() {
  const [quantity, setQuantity] = useState(9);
  return (
    <div className="flex flex-wrap items-center gap-6">
      <div className="flex items-center gap-3">
        <Button
          size="icon"
          variant="secondary"
          aria-label="One less"
          disabled={quantity === 1}
          onClick={() => setQuantity(quantity - 1)}
        >
          <MinusIcon />
        </Button>
        <NumberTicker value={quantity} className="min-w-6 justify-center text-lg font-medium" />
        <Button size="icon" variant="secondary" aria-label="One more" onClick={() => setQuantity(quantity + 1)}>
          <PlusIcon />
        </Button>
      </div>
      <NumberTicker
        value={quantity * 1249}
        format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }}
        className="text-2xl font-semibold tracking-tight"
      />
    </div>
  );
}
