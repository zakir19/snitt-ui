import { Kbd } from '@snitt-ui/react/kbd';

export default function KbdInText() {
  return (
    <p className="max-w-prose text-sm leading-7">
      Press <Kbd keys="mod+enter" className="align-middle" /> to send the reply, or{' '}
      <Kbd keys="escape" className="align-middle" /> to go back to the inbox.
    </p>
  );
}
