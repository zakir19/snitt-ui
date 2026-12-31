import { Markdown } from '@snitt-ui/react/markdown';

const untrusted = `A review from a stranger:

<img src="x" onerror="alert(1)">

[Click for a discount](javascript:alert(1))

![receipt](https://tracker.example/pixel.png?order=4821)`;

export default function MarkdownSafety() {
  return (
    <div className="mx-auto w-full max-w-xl text-sm">
      <Markdown imageOrigins={['https://cdn.nordlund.example']}>{untrusted}</Markdown>
    </div>
  );
}
