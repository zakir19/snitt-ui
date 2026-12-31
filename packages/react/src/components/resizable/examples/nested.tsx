import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@snitt-ui/react/resizable';

const folders = ['Inbox', 'Returns', 'Suppliers', 'Sent'];

export default function ResizableNested() {
  return (
    <ResizablePanelGroup className="h-80! w-full max-w-2xl">
      <ResizablePanel defaultSize="26%" minSize={80}>
        <ul className="grid gap-1 p-3 text-sm">
          {folders.map((folder) => (
            <li key={folder} className="truncate rounded-md px-2 py-1 first:bg-muted first:font-medium">
              {folder}
            </li>
          ))}
        </ul>
      </ResizablePanel>
      <ResizableHandle aria-label="Resize folders" />
      <ResizablePanel minSize={120}>
        <ResizablePanelGroup orientation="vertical">
          <ResizablePanel defaultSize="45%" minSize={64}>
            <div className="p-4 text-sm">
              <p className="font-medium">Return of trail boots</p>
              <p className="mt-1 text-muted-foreground">Aksel Berg, today at 09:12</p>
            </div>
          </ResizablePanel>
          <ResizableHandle aria-label="Resize message list" />
          <ResizablePanel minSize={64}>
            <p className="p-4 text-sm">Hi, the boots are one size too small. Could I swap them for a 43?</p>
          </ResizablePanel>
        </ResizablePanelGroup>
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
