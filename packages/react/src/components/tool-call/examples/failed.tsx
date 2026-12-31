'use client';

import { ToolCallGroup, type ToolPart } from '@snitt-ui/react/tool-call';
import { useState } from 'react';

export default function ToolCallFailed() {
  const [retried, setRetried] = useState(false);
  const parts: ToolPart[] = [
    { type: 'tool-findInvoice', toolCallId: 'a', title: 'Find invoice', state: 'output-available', input: { invoice: 'INV-2291' }, output: { due: '2026-12-31' }, duration: 310 },
    retried
      ? { type: 'tool-sendReminder', toolCallId: 'b', title: 'Send reminder', state: 'output-available', input: { to: 'aksel@nordlund.example' }, output: 'Sent', duration: 900 }
      : { type: 'tool-sendReminder', toolCallId: 'b', title: 'Send reminder', state: 'output-error', input: { to: 'aksel@nordlund.example' }, errorText: 'The mail server did not answer. Try again in a moment.' },
    { type: 'tool-addNote', toolCallId: 'c', title: 'Add note', state: retried ? 'output-available' : 'output-denied', input: { note: 'Reminder sent by the assistant' }, duration: 80 },
  ];
  return <ToolCallGroup className="w-full max-w-md" parts={parts} onRetry={() => setRetried(true)} />;
}
