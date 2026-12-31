import { VoiceInput, VoiceInputBar, VoiceInputButton, VoiceInputMessage } from '@snitt-ui/react/voice-input';

// These stand in for what the browser answers. Leave `getStream` out in your app.
const blocked = () => Promise.reject(new DOMException('No', 'NotAllowedError'));
const missing = () => Promise.reject(new DOMException('No', 'NotFoundError'));

export default function States() {
  return (
    <div className="grid w-full max-w-sm gap-4">
      {[
        ['Press to see a blocked microphone', blocked],
        ['Press to see a missing microphone', missing],
      ].map(([title, getStream]) => (
        <div key={title as string} className="grid gap-1.5">
          <p className="text-sm font-medium">{title as string}</p>
          <VoiceInput getStream={getStream as () => Promise<MediaStream>}>
            <VoiceInputBar>
              <VoiceInputButton />
            </VoiceInputBar>
            <VoiceInputMessage />
          </VoiceInput>
        </div>
      ))}
      <div className="grid gap-1.5">
        <p className="text-sm font-medium">Disabled</p>
        <VoiceInput disabled />
      </div>
    </div>
  );
}
