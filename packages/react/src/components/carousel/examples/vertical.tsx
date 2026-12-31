import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from '@snitt-ui/react/carousel';

const notes = [
  'Order 1042 is packed and waiting for the courier.',
  'The wind anoraks arrive on Thursday.',
  'Two returns need a new label.',
  'Invoice 2208 has been paid.',
];

export default function CarouselVertical() {
  return (
    <Carousel aria-label="Notes for today" orientation="vertical" className="max-w-xs items-center">
      <CarouselPrevious />
      <CarouselContent className="h-48! w-full">
        {notes.map((note) => (
          <CarouselItem key={note} className="basis-[70%]">
            <p className="p-4 text-sm">{note}</p>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselNext />
    </Carousel>
  );
}
