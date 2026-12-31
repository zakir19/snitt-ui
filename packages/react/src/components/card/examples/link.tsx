import { Button } from '@snitt-ui/react/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardLink, CardTitle } from '@snitt-ui/react/card';
import { StarIcon } from 'lucide-react';
import { useState } from 'react';

export default function CardAsLink() {
  const [starred, setStarred] = useState(false);
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle render={<h3 />}>
          <CardLink href="#shell-jacket">Fjäll shell jacket</CardLink>
        </CardTitle>
        <CardDescription>24 in stock</CardDescription>
        <CardAction>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Favourite"
            aria-pressed={starred}
            onClick={() => setStarred(!starred)}
          >
            <StarIcon className={starred ? 'fill-current' : undefined} />
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>Three layers, taped seams and a hood that fits over a helmet.</CardContent>
    </Card>
  );
}
