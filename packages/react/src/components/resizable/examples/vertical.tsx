import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@snitt-ui/react/resizable';

export default function ResizableVertical() {
  return (
    <ResizablePanelGroup orientation="vertical" className="h-72! w-full max-w-sm">
      <ResizablePanel defaultSize="60%" minSize={56}>
        <div className="p-4 text-sm">
          <p className="font-medium">Packing note</p>
          <p className="mt-1 text-muted-foreground">Fold the jacket once. Put the socks in the hood.</p>
        </div>
      </ResizablePanel>
      <ResizableHandle withHandle aria-label="Resize note and history" />
      <ResizablePanel minSize={56}>
        <p className="p-4 text-sm text-muted-foreground">Noor Haddad edited this on Monday.</p>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
