import { missingMeta } from '../lib/meta.ts';
import { Message } from '../ui/message.tsx';

export const meta = missingMeta;

export default function NotFound() {
  return (
    <main id="content" className="mx-auto max-w-3xl px-5 py-24">
      <Message title="This page does not exist">The address may have changed. Look for it in the list of components.</Message>
    </main>
  );
}
