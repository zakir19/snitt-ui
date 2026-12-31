import { PromptInput, PromptInputSubmit, PromptInputTextarea, PromptInputToolbar, type PromptInputMenu } from '@snitt-ui/react/prompt-input';

const menus: PromptInputMenu[] = [
  {
    trigger: '/',
    items: [
      { value: 'late', label: 'Late orders', description: 'List what is past its date' },
      { value: 'reorder', label: 'Reorder', description: 'Draft a purchase order' },
      { value: 'invoice', label: 'Invoice', description: 'Find an invoice' },
    ],
    onSelect: (item) => `${item.label}: `,
  },
  {
    trigger: '@',
    items: [
      { value: 'maja', label: 'Maja Lindqvist', description: 'Store manager' },
      { value: 'aksel', label: 'Aksel Berg', description: 'Customer' },
      { value: 'noor', label: 'Noor Haddad', description: 'Warehouse' },
      { value: 'jonas', label: 'Jonas Ek', description: 'Finance' },
    ],
  },
];

export default function PromptInputMenus() {
  return (
    <div className="mx-auto flex h-80 w-full max-w-lg flex-col justify-end">
      <PromptInput onSubmit={() => {}}>
        <PromptInputTextarea menus={menus} placeholder="Type / for commands or @ for people" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
