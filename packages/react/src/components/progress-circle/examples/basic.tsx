import { Button } from '@snitt-ui/react/button';
import { ProgressValue } from '@snitt-ui/react/progress';
import { ProgressCircle } from '@snitt-ui/react/progress-circle';
import { useEffect, useState } from 'react';

export default function ProgressCircleBasic() {
  const [value, setValue] = useState(65);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setValue((now) => Math.min(100, now + 9)), 350);
    return () => clearInterval(timer);
  }, [running]);

  return (
    <div className="flex items-center gap-4">
      <ProgressCircle value={value} aria-label="Uploading invoices" className="size-14">
        <ProgressValue className="text-xs text-foreground" />
      </ProgressCircle>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          if (value === 100) setValue(0);
          setRunning(true);
        }}
      >
        {value === 100 ? 'Upload again' : 'Continue upload'}
      </Button>
    </div>
  );
}
