'use client';

import { Checkbox, CheckboxGroup } from '@snitt-ui/react/checkbox';
import { Field, FieldLabel } from '@snitt-ui/react/field';
import { useState } from 'react';

const orders = [
  { id: 'NL-1041', name: 'NL-1041, Maja Lindqvist' },
  { id: 'NL-1042', name: 'NL-1042, Aksel Berg' },
  { id: 'NL-1043', name: 'NL-1043, Noor Haddad' },
];

export default function CheckboxSelectAll() {
  const [picked, setPicked] = useState<string[]>(['NL-1042']);
  return (
    <CheckboxGroup
      aria-label="Orders to print"
      value={picked}
      onValueChange={setPicked}
      allValues={orders.map((order) => order.id)}
      className="max-w-sm"
    >
      <Field orientation="inline">
        <Checkbox parent />
        <FieldLabel>All orders</FieldLabel>
      </Field>
      <div className="grid gap-3 ps-7">
        {orders.map((order) => (
          <Field key={order.id} orientation="inline">
            <Checkbox value={order.id} />
            <FieldLabel>{order.name}</FieldLabel>
          </Field>
        ))}
      </div>
    </CheckboxGroup>
  );
}
