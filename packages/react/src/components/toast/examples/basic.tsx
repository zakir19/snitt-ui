import { Button } from '@snitt/react/button';
import { toast, Toaster } from '@snitt/react/toast';

export default function ToastBasic() {
  return (
    <>
      <Button
        variant="outline"
        onClick={() => toast.success('Order saved', { description: 'Order 1042 for Maja Lindqvist.' })}
      >
        Save order
      </Button>
      <Toaster />
    </>
  );
}
