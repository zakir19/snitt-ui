import { Button } from '@snitt/react/button';
import { toast, Toaster } from '@snitt/react/toast';

export default function ToastUndo() {
  return (
    <>
      <Button
        variant="outline"
        onClick={() =>
          toast('Customer archived', {
            description: 'Aksel Berg is hidden from new orders.',
            action: { label: 'Undo', onClick: () => toast.success('Customer restored') },
          })
        }
      >
        Archive customer
      </Button>
      <Toaster />
    </>
  );
}
