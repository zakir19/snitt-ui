import { Button } from '@snitt-ui/react/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@snitt-ui/react/card';

export default function CardBasic() {
  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle render={<h3 />}>Order 1042</CardTitle>
        <CardDescription>Maja Lindqvist, Umeå</CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm">
            Edit
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>One shell jacket and two pairs of wool socks. Packed, waiting for pickup.</CardContent>
      <CardFooter>
        <Button size="sm">Book pickup</Button>
        <Button size="sm" variant="ghost">
          Print label
        </Button>
      </CardFooter>
    </Card>
  );
}
