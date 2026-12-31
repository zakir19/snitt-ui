import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupText, InputGroupTextarea } from '@snitt-ui/react/input-group';
import { useState } from 'react';

export default function InputGroupMessage() {
  const [text, setText] = useState('');
  return (
    <form
      className="max-w-sm"
      onSubmit={(event) => {
        event.preventDefault();
        setText('');
      }}
    >
      <InputGroup>
        <InputGroupTextarea
          aria-label="Reply to Jonas Ek"
          placeholder="Write a reply to Jonas"
          maxLength={500}
          value={text}
          onValueChange={setText}
        />
        <InputGroupAddon align="block-end">
          <InputGroupText className="me-auto text-xs tabular-nums">{text.length} of 500</InputGroupText>
          <InputGroupButton type="submit" size="sm" variant="default" disabled={!text.trim()} focusableWhenDisabled>
            Send reply
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
