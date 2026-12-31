import { Carousel, CarouselContent, CarouselDots, CarouselItem, CarouselNext, CarouselPrevious } from '@snitt-ui/react/carousel';

const products = [
  { name: 'Storm jacket', price: '2 190 kr', fill: 'bg-primary text-primary-foreground' },
  { name: 'Trail boots', price: '1 890 kr', fill: 'bg-warning text-warning-foreground' },
  { name: 'Wool socks', price: '149 kr', fill: 'bg-foreground text-background' },
  { name: 'Day pack', price: '890 kr', fill: 'bg-block text-foreground' },
];

export default function CarouselBasic() {
  return (
    <Carousel aria-label="New this week" className="max-w-sm">
      <CarouselContent>
        {products.map((product) => (
          <CarouselItem key={product.name} className="basis-[88%]">
            <div className={`grid h-52 content-end p-5 ${product.fill}`}>
              <p className="text-lg font-semibold">{product.name}</p>
              <p className="text-sm tabular-nums">{product.price}</p>
            </div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <div className="flex items-center justify-between gap-2">
        <CarouselPrevious />
        <CarouselDots />
        <CarouselNext />
      </div>
    </Carousel>
  );
}
