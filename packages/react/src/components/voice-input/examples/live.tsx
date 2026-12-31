import { VoiceInput } from '@snitt-ui/react/voice-input';
import { useEffect, useRef, useState } from 'react';

const sentence = 'Please send Elin a new shell parka in size medium before Friday'.split(' ');

export default function Live() {
  const [words, setWords] = useState('');
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  // Stands in for your speech recognition, which would read the stream from `onStart`.
  const hear = () => {
    let count = 0;
    setWords('');
    timer.current = setInterval(() => {
      count += 1;
      setWords(sentence.slice(0, count).join(' '));
      if (count === sentence.length) clearInterval(timer.current);
    }, 350);
  };
  const deafen = () => clearInterval(timer.current);

  useEffect(() => deafen, []);

  return (
    <VoiceInput
      className="max-w-sm"
      transcript={words}
      onStart={hear}
      onStop={deafen}
      onCancel={() => {
        deafen();
        setWords('');
      }}
    />
  );
}
