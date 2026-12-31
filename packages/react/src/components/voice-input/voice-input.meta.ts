import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Voice input',
  category: 'ai',
  summary: 'Press to talk, with bars that follow your real voice. Your app gets the audio or the live text.',
  aliases: ['Speech input', 'Dictation', 'Voice recorder', 'Push to talk', 'Microphone button'],
  anatomy: `<VoiceInput onAudio={transcribe}>
  <VoiceInputBar>
    <VoiceInputButton />
    <VoiceInputLevels />
    <VoiceInputCancel />
  </VoiceInputBar>
  <VoiceInputMessage />
  <VoiceInputTranscript />
</VoiceInput>`,
  parts: ['VoiceInput', 'VoiceInputBar', 'VoiceInputButton', 'VoiceInputLevels', 'VoiceInputCancel', 'VoiceInputMessage', 'VoiceInputTranscript'],
  motion: 'Press the microphone and a meter opens out of it. Your voice starts in the middle bar and ripples outwards. Stop and it folds back in.',
  examples: [
    { id: 'basic', title: 'Record a note', description: 'Tap to start and stop, or hold the button while you speak. `onAudio` gets the recording.' },
    { id: 'live', title: 'Live text', description: 'Start your own speech recognition in `onStart` and pass the words back as `transcript`.' },
    { id: 'source', title: 'Another source of sound', description: 'Pass `getStream` to pick a device. Here a generated tone stands in, so you can try it without a microphone.' },
    { id: 'states', title: 'When it cannot listen', description: 'Each problem says what to do about it.' },
  ],
  keyboard: [
    { keys: ['Enter'], does: 'Starts or stops listening.' },
    { keys: ['Space'], does: 'Starts or stops listening.' },
    { keys: ['Escape'], does: 'Cancels and throws the recording away.' },
  ],
  accessibility: {
    handled: [
      'Starting, stopping and cancelling are announced. Errors are read at once.',
      'Holding is never needed: a tap starts and a tap stops.',
      'With reduced motion on, one level bar stands in for the moving ones.',
    ],
    yours: ['Always offer typing as well.', 'Say where the audio goes before you send it anywhere.'],
  },
  usage: {
    use: ['Dictating a message or a note.'],
    avoid: ['A live call with an assistant. That needs turn taking and interruption.'],
  },
  related: ['prompt-input', 'button', 'textarea'],
});
