import { Button } from '@snitt-ui/react/button';
import { toast, Toaster } from '@snitt-ui/react/toast';

function sendInvoice(fail: boolean) {
  return new Promise<string>((resolve, reject) => {
    setTimeout(() => (fail ? reject(new Error('offline')) : resolve('noor@nordlund.example')), 1600);
  });
}

export default function ToastPromise() {
  const send = (fail: boolean) =>
    toast.promise(sendInvoice(fail), {
      loading: 'Sending invoice',
      success: (email) => ({ title: 'Invoice sent', description: `It is on its way to ${email}.` }),
      error: {
        title: 'Invoice not sent',
        description: 'Check your connection, then send it again.',
        action: { label: 'Try again', onClick: () => send(false) },
      },
    });
  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="outline" onClick={() => send(false)}>
        Send invoice
      </Button>
      <Button variant="ghost" onClick={() => send(true)}>
        Send while offline
      </Button>
      <Toaster />
    </div>
  );
}
