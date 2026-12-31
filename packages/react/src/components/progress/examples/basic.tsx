import { Button } from '@snitt-ui/react/button';
import { Progress, ProgressLabel, ProgressValue } from '@snitt-ui/react/progress';
import { useEffect, useState } from 'react';

export default function ProgressBasic() {
  const [value, setValue] = useState(45);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setValue((now) => Math.min(100, now + 11)), 400);
    return () => clearInterval(timer);
  }, [running]);

  return (
    <div className="grid w-full max-w-sm gap-3">
      <Progress value={value}>
        <ProgressLabel>Uploading product photos</ProgressLabel>
        <ProgressValue />
      </Progress>
      <Button
        variant="outline"
        size="sm"
        className="justify-self-start"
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
