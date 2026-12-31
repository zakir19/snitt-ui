import { Carousel, CarouselContent, CarouselItem, CarouselThumbnails } from '@snitt-ui/react/carousel';

const views = [
  { name: 'Front', fill: 'bg-primary text-primary-foreground' },
  { name: 'Back', fill: 'bg-foreground text-background' },
  { name: 'Hood', fill: 'bg-warning text-warning-foreground' },
  { name: 'Lining', fill: 'bg-success text-success-foreground' },
];

export default function CarouselWithThumbnails() {
  return (
    <Carousel aria-label="Storm jacket" className="max-w-xs">
      <CarouselContent>
        {views.map((view) => (
          <CarouselItem key={view.name}>
            <div className={`grid h-64 place-content-center text-lg font-semibold ${view.fill}`}>{view.name}</div>
          </CarouselItem>
        ))}
      </CarouselContent>
      <CarouselThumbnails>{(index) => <span>{views[index]?.name}</span>}</CarouselThumbnails>
    </Carousel>
  );
}
