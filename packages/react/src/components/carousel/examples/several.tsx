import { Carousel, CarouselContent, CarouselDots, CarouselItem, CarouselNext, CarouselPrevious } from '@snitt-ui/react/carousel';

const staff = ['Maja Lindqvist', 'Aksel Berg', 'Noor Haddad', 'Jonas Ek', 'Elin Sjöberg', 'Omar Nyström', 'Tove Ahlgren'];

export default function CarouselSeveral() {
  return (
    <Carousel aria-label="The team" className="max-w-xl [--carousel-gap:var(--cut,2px)]">
      <CarouselContent>
        {staff.map((name) => (
          <CarouselItem key={name} className="basis-1/2 sm:basis-1/3">
            <div className="grid h-32 content-end p-4 text-sm font-medium">{name}</div>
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
