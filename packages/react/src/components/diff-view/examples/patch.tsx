import { DiffView } from '@snitt-ui/react/diff-view';

const patch = `--- a/src/invoice.ts
+++ b/src/invoice.ts
@@ -12,7 +12,7 @@ export interface Invoice {
   id: string;
   customer: string;
   total: number;
-  dueInDays: 10;
+  dueInDays: 30;
   sentAt?: string;
   paidAt?: string;
 }
@@ -48,4 +48,6 @@ export function isOverdue(invoice: Invoice, today: string) {
   if (invoice.paidAt) return false;
-  return today > invoice.sentAt;
+  if (!invoice.sentAt) return false;
+  const due = addDays(invoice.sentAt, invoice.dueInDays);
+  return today > due;
 }
`;

export default function DiffViewPatch() {
  return <DiffView className="max-w-2xl" patch={patch} />;
}
