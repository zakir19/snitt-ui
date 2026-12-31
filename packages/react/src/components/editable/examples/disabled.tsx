'use client';

import { Editable } from '@snitt-ui/react/editable';

export default function DisabledEditable() {
  return (
    <div className="grid w-full max-w-sm gap-2">
      <Editable label="order number" readOnly defaultValue="Order 1042" />
      <Editable label="warehouse" disabled defaultValue="Uppsala warehouse" />
      <Editable label="nickname" placeholder="No nickname" />
    </div>
  );
}
