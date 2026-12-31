import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@snitt-ui/react/resizable';

export default function ResizableBasic() {
  return (
    <ResizablePanelGroup className="h-56! w-full max-w-xl">
      <ResizablePanel defaultSize="40%" minSize={96}>
        <div className="p-4 text-sm">
          <p className="font-medium">Orders</p>
          <p className="mt-1 text-muted-foreground">12 waiting to be packed</p>
        </div>
      </ResizablePanel>
      <ResizableHandle aria-label="Resize orders and details" />
      <ResizablePanel minSize={120}>
        <div className="p-4 text-sm">
          <p className="font-medium">Order 1042</p>
          <p className="mt-1 text-muted-foreground">Maja Lindqvist. Storm jacket and wool socks.</p>
        </div>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
