import { Textarea } from '@snitt-ui/react/textarea';

export default function TextareaRows() {
  return (
    <div className="grid max-w-sm gap-3">
      <Textarea size="sm" minRows={1} maxRows={4} aria-label="Short comment" placeholder="Add a comment" />
      <Textarea aria-label="Reply to Maja" placeholder="Reply to Maja" minRows={2} maxRows={6} />
      <Textarea
        size="lg"
        maxRows={3}
        aria-label="Return instructions"
        defaultValue={'Pack the jacket in its original bag.\nAdd the return slip.\nSeal the box.\nDrop it at any post office.\nKeep the receipt until the refund arrives.'}
      />
    </div>
  );
}
