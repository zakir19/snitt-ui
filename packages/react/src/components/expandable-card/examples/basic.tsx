import {
  ExpandableCard,
  ExpandableCardBody,
  ExpandableCardContent,
  ExpandableCardDescription,
  ExpandableCardHeader,
  ExpandableCardMedia,
  ExpandableCardTitle,
  ExpandableCardTrigger,
} from '@snitt-ui/react/expandable-card';

/** Stands in for a product photo, so the example works without any files. */
function photo(sky: string, far: string, near: string) {
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="${sky}"/><circle cx="520" cy="190" r="60" fill="white"/><path d="M0 420 220 200 390 380 520 270 800 470V600H0Z" fill="${far}"/><path d="M0 470 190 360 420 520 610 410 800 510V600H0Z" fill="${near}"/></svg>`,
  )}`;
}

const products = [
  {
    name: 'Shell jacket',
    short: 'Waterproof, 320 g',
    text: 'Three layers with taped seams and a hood that fits over a helmet. Maja tested it for a week on Kungsleden and stayed dry.',
    stock: '24 in stock, sizes XS to XL.',
    image: photo('lightsteelblue', 'slategray', 'darkslategray'),
  },
  {
    name: 'Trail backpack',
    short: '28 litres with a rain cover',
    text: 'A back panel that lets air through, two bottle pockets and a lid you can open with one hand.',
    stock: '9 in stock.',
    image: photo('peachpuff', 'rosybrown', 'saddlebrown'),
  },
];

export default function ExpandableCardProducts() {
  return (
    <div className="grid w-full max-w-md grid-cols-2 items-start gap-3">
      {products.map((product) => (
        <ExpandableCard key={product.name}>
          <ExpandableCardTrigger>
            <ExpandableCardMedia>
              <img src={product.image} alt="" />
            </ExpandableCardMedia>
            <ExpandableCardHeader>
              <ExpandableCardTitle>{product.name}</ExpandableCardTitle>
              <ExpandableCardDescription>{product.short}</ExpandableCardDescription>
            </ExpandableCardHeader>
          </ExpandableCardTrigger>
          <ExpandableCardContent>
            <ExpandableCardMedia>
              <img src={product.image} alt="" />
            </ExpandableCardMedia>
            <ExpandableCardHeader>
              <ExpandableCardTitle>{product.name}</ExpandableCardTitle>
              <ExpandableCardDescription>{product.short}</ExpandableCardDescription>
            </ExpandableCardHeader>
            <ExpandableCardBody className="grid gap-3">
              <p>{product.text}</p>
              <p className="text-muted-foreground">{product.stock}</p>
            </ExpandableCardBody>
          </ExpandableCardContent>
        </ExpandableCard>
      ))}
    </div>
  );
}
