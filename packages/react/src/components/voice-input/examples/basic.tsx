import { VoiceInput } from '@snitt-ui/react/voice-input';
import { useState } from 'react';

export default function Basic() {
  const [note, setNote] = useState('');

  return (
    <div className="grid w-full max-w-sm gap-2">
      <p className="text-sm font-medium">Note for the warehouse</p>
      <VoiceInput onAudio={(audio, { duration }) => setNote(`Recorded ${Math.round(duration / 1000)} seconds, ${Math.ceil(audio.size / 1024)} kB.`)} />
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {note}
      </p>
    </div>
  );
}
