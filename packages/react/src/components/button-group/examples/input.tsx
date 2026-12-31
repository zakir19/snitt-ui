'use client';

import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { ButtonGroup, ButtonGroupText } from '@snitt-ui/react/button-group';
import { Input } from '@snitt-ui/react/input';

export default function ButtonGroupInput() {
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState('');
  return (
    <form
      className="grid w-full max-w-sm gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        setApplied(code);
      }}
    >
      <ButtonGroup aria-label="Discount code">
        <ButtonGroupText render={<label htmlFor="discount-code" />}>Code</ButtonGroupText>
        <Input id="discount-code" value={code} onValueChange={setCode} autoComplete="off" />
        <Button type="submit" variant="outline">
          Apply
        </Button>
      </ButtonGroup>
      <p role="status" className="text-sm text-muted-foreground">
        {applied ? `${applied} added to the order.` : ''}
      </p>
    </form>
  );
}
