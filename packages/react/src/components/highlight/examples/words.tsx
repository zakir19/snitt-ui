import { Highlight } from '@snitt-ui/react/highlight';

export default function HighlightWords() {
  return (
    <p className="max-w-sm text-sm leading-6">
      <Highlight query={['wool', 'waterproof', 'recycled']}>
        The Fjäll parka is waterproof, lined with recycled wool and cut long enough to sit on a wet bench.
      </Highlight>
    </p>
  );
}
