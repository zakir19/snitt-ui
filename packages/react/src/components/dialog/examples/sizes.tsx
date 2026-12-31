import { Button } from '@snitt-ui/react/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@snitt-ui/react/dialog';

export default function DialogSizes() {
  return (
    <div className="flex flex-wrap gap-3">
      {(['sm', 'default', 'lg', 'xl', 'full'] as const).map((size) => (
        <Dialog key={size}>
          <DialogTrigger render={<Button variant="outline">{size}</Button>} />
          <DialogContent size={size}>
            <DialogHeader>
              <DialogTitle>Order NL-20418</DialogTitle>
            </DialogHeader>
            <DialogBody>
              <p>Two items, packed on Tuesday. The parcel is on its way to Umeå.</p>
            </DialogBody>
          </DialogContent>
        </Dialog>
      ))}
    </div>
  );
}
