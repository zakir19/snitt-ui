import { Card, CardContent, CardDescription, CardGroup, CardHeader, CardLink, CardTitle } from '@snitt-ui/react/card';

const places = [
  { id: 'orders', title: 'Orders', description: '12 to pack', text: 'Oldest one came in yesterday.' },
  { id: 'returns', title: 'Returns', description: '3 to check', text: 'Two jackets and a tent.' },
  { id: 'invoices', title: 'Invoices', description: '1 overdue', text: 'Berg Outdoor, 4 days late.' },
];

export default function CardGroupExample() {
  return (
    <CardGroup>
      {places.map((place) => (
        <Card key={place.id}>
          <CardHeader>
            <CardTitle render={<h3 />}>
              <CardLink href={`#${place.id}`}>{place.title}</CardLink>
            </CardTitle>
            <CardDescription>{place.description}</CardDescription>
          </CardHeader>
          <CardContent>{place.text}</CardContent>
        </Card>
      ))}
    </CardGroup>
  );
}
