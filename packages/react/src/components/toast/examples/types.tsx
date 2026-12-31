import { Button } from '@snitt-ui/react/button';
import { toast, Toaster } from '@snitt-ui/react/toast';

export default function ToastTypes() {
  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="outline" onClick={() => toast('Draft kept')}>
        Plain
      </Button>
      <Button variant="outline" onClick={() => toast.info('Stock counts update at 06:00')}>
        Info
      </Button>
      <Button variant="outline" onClick={() => toast.success('Parcel booked')}>
        Success
      </Button>
      <Button variant="outline" onClick={() => toast.warning('Only 2 left of Fjäll jacket, size M')}>
        Warning
      </Button>
      <Button
        variant="outline"
        onClick={() => toast.error('Payment failed', { description: 'Ask Jonas Ek for another card.' })}
      >
        Error
      </Button>
      <Button variant="ghost" onClick={() => toast.dismiss()}>
        Dismiss all
      </Button>
      <Toaster />
    </div>
  );
}
