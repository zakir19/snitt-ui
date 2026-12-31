import { Carousel, CarouselContent, CarouselDots, CarouselItem } from '@snitt-ui/react/carousel';

const offers = ['Free delivery over 500 kr', 'Returns are open for 60 days', 'Winter boots are back in stock'];

export default function CarouselAutoplay() {
  return (
    <Carousel aria-label="Offers" autoplay={5000} className="max-w-sm">
      <CarouselContent>
        {offers.map((offer) => (
          <CarouselItem key={offer}>
            <p className="grid h-28 place-content-center px-6 text-center font-medium">{offer}</p>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselDots />
    </Carousel>
  );
}
