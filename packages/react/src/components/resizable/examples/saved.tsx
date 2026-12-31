import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@snitt-ui/react/resizable';

export default function ResizableSaved() {
  return (
    <ResizablePanelGroup autoSaveId="customer-desk" className="h-40! w-full max-w-xl">
      <ResizablePanel id="customers" defaultSize="50%" minSize={96}>
        <p className="p-4 text-sm">Customers</p>
      </ResizablePanel>
      <ResizableHandle aria-label="Resize customers" />
      <ResizablePanel id="notes" minSize={96}>
        <p className="p-4 text-sm">Notes. Reload the page and the sizes stay.</p>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
