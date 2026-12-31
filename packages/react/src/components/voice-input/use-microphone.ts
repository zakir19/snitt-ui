'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type VoiceInputStatus = 'idle' | 'asking' | 'listening' | 'processing' | 'denied' | 'no-device' | 'unsupported' | 'failed';

export interface VoiceRecording {
  /** How long it ran, in milliseconds. */
  duration: number;
}

export interface MicrophoneOptions {
  /** Called when listening starts, with the live microphone, for your own speech recognition. */
  onStart?: (stream: MediaStream) => void;
  /** Called when the person stops. */
  onStop?: () => void;
  /** Called when the person cancels. Nothing is handed over. */
  onCancel?: () => void;
  /**
   * Called with the recording when the person stops. Return a promise to show
   * that you are working on it. Without this nothing is recorded.
   */
  onAudio?: (audio: Blob, recording: VoiceRecording) => unknown;
  /** Where the sound comes from, to pick a device. */
  getStream: (() => Promise<MediaStream>) | undefined;
  /** It stops by itself after this many seconds. */
  maxSeconds: number;
}

/** Between silence and a loud voice, from 0 to 1, out of one slice of sound. */
function loudness(samples: Float32Array): number {
  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  const decibels = 10 * Math.log10(sum / samples.length || 1e-10);
  // Below -50 decibels is the hum of a quiet room.
  return Math.min(1, Math.max(0, (decibels + 50) / 40));
}

const problemOf = (error: unknown): VoiceInputStatus => {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'no-device';
  return 'failed';
};

interface Session {
  stream: MediaStream;
  context: AudioContext;
  recorder?: MediaRecorder;
  chunks: Blob[];
  since: number;
  limit: ReturnType<typeof setTimeout>;
}

/** The microphone and its states. It hands audio to the app and sends it nowhere. */
export function useMicrophone(options: MicrophoneOptions) {
  const [status, setStatus] = useState<VoiceInputStatus>('idle');
  const latest = useRef(options);
  const session = useRef<Session | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const samples = useRef<Float32Array<ArrayBuffer> | null>(null);
  // Every start, stop and cancel makes what was still on its way out of date.
  const turn = useRef(0);
  const state = useRef<VoiceInputStatus>('idle');

  useEffect(() => {
    latest.current = options;
  });

  const move = useCallback((next: VoiceInputStatus): void => {
    state.current = next;
    setStatus(next);
  }, []);

  const release = useCallback((): void => {
    const current = session.current;
    session.current = null;
    analyser.current = null;
    if (!current) return;
    clearTimeout(current.limit);
    for (const track of current.stream.getTracks()) track.stop();
    void current.context.close();
  }, []);

  const cancel = useCallback((): void => {
    if (state.current === 'idle') return;
    turn.current += 1;
    const recorder = session.current?.recorder;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = null;
      recorder.stop();
    }
    release();
    move('idle');
    latest.current.onCancel?.();
  }, [move, release]);

  const stop = useCallback((): void => {
    const current = session.current;
    if (!current || state.current !== 'listening') return;
    const mine = (turn.current += 1);
    const duration = Math.round(performance.now() - current.since);
    latest.current.onStop?.();

    const hand = (): void => {
      release();
      const { onAudio } = latest.current;
      if (!onAudio || !current.recorder) return move('idle');
      const audio = new Blob(current.chunks, { type: current.recorder.mimeType });
      const done = (next: VoiceInputStatus): void => {
        if (turn.current === mine) move(next);
      };
      try {
        const result = onAudio(audio, { duration });
        if (!(result instanceof Promise)) return move('idle');
        move('processing');
        result.then(
          () => done('idle'),
          () => done('failed'),
        );
      } catch {
        move('failed');
      }
    };

    if (current.recorder && current.recorder.state !== 'inactive') {
      move('processing');
      current.recorder.onstop = hand;
      current.recorder.stop();
    } else hand();
  }, [move, release]);

  const start = useCallback(async (): Promise<void> => {
    if (state.current === 'asking' || state.current === 'listening' || state.current === 'processing') return;
    const mine = (turn.current += 1);
    const { getStream = () => navigator.mediaDevices.getUserMedia({ audio: true }) } = latest.current;
    if (typeof AudioContext === 'undefined' || (!latest.current.getStream && !navigator.mediaDevices?.getUserMedia)) return move('unsupported');
    move('asking');
    // Made during the press, or the browser keeps it asleep.
    const context = new AudioContext();
    let stream: MediaStream | undefined;
    try {
      stream = await getStream();
      if (turn.current !== mine) throw new Error('cancelled');
      void context.resume();
      const node = context.createAnalyser();
      node.fftSize = 1024;
      context.createMediaStreamSource(stream).connect(node);
      analyser.current = node;
      samples.current = new Float32Array(node.fftSize);
      const chunks: Blob[] = [];
      let recorder: MediaRecorder | undefined;
      if (latest.current.onAudio) {
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (event) => chunks.push(event.data);
        recorder.start();
      }
      session.current = { stream, context, recorder, chunks, since: performance.now(), limit: setTimeout(stop, latest.current.maxSeconds * 1000) };
      // A headset that is pulled out ends the track without being asked.
      stream.getAudioTracks()[0]?.addEventListener('ended', stop);
      move('listening');
      latest.current.onStart?.(stream);
    } catch (error) {
      for (const track of stream?.getTracks() ?? []) track.stop();
      void context.close();
      if (turn.current === mine) move(problemOf(error));
    }
  }, [move, stop]);

  /** How loud it is now, from 0 to 1. */
  const level = useCallback((): number => {
    if (!analyser.current || !samples.current) return 0;
    analyser.current.getFloatTimeDomainData(samples.current);
    return loudness(samples.current);
  }, []);

  useEffect(
    () => () => {
      turn.current += 1;
      release();
    },
    [release],
  );

  return { status, start, stop, cancel, level };
}
