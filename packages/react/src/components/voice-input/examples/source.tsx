import { VoiceInput } from '@snitt-ui/react/voice-input';

// A tone that swells and fades like speech. In your app, ask for a device here.
async function tone() {
  const context = new AudioContext();
  void context.resume();
  const voice = context.createOscillator();
  const volume = context.createGain();
  const swell = context.createOscillator();
  const depth = context.createGain();
  const out = context.createMediaStreamDestination();
  volume.gain.value = 0.05;
  depth.gain.value = 0.05;
  swell.frequency.value = 2.3;
  swell.connect(depth).connect(volume.gain);
  voice.connect(volume).connect(out);
  voice.start();
  swell.start();
  const [track] = out.stream.getTracks();
  const stop = track!.stop.bind(track);
  track!.stop = () => {
    stop();
    void context.close();
  };
  return out.stream;
}

export default function Source() {
  return <VoiceInput getStream={tone} />;
}
