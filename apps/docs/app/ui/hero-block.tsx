import { useEffect, useState } from 'react';
import { Approval, ApprovalActions, type ApprovalDecision } from '@snitt-ui/react/approval';
import { Calendar } from '@snitt-ui/react/calendar';
import { Message, MessageContent } from '@snitt-ui/react/message';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup, type ResizableHandleProps } from '@snitt-ui/react/resizable';
import { Sortable, SortableHandle, SortableItem, SortableMenu } from '@snitt-ui/react/sortable';
import { ToolCallGroup, type ToolPart } from '@snitt-ui/react/tool-call';
import { Button } from '@snitt-ui/react/button';
import { NewOrder, Orders, Sales } from './preview-board.tsx';

const LIST: Record<string, string> = { shell: 'Shell jacket', boots: 'Trail boots', socks: 'Wool socks', pack: 'Day pack' };

function PackingList() {
  const [order, setOrder] = useState(Object.keys(LIST));
  return (
    <div className="grid content-start gap-4 p-6">
      <h3 className="font-semibold">Packing order</h3>
      <Sortable aria-label="Packing order" onReorder={setOrder}>
        {order.map((id) => (
          <SortableItem key={id} value={id} label={LIST[id] ?? id}>
            <SortableHandle />
            <span className="min-w-0 truncate">{LIST[id]}</span>
            <SortableMenu />
          </SortableItem>
        ))}
      </Sortable>
    </div>
  );
}

function Holiday() {
  return (
    <div className="grid justify-center p-4">
      <Calendar mode="range" aria-label="Shop holiday" defaultValue={{ start: '2026-06-15', end: '2026-06-24' }} defaultMonth="2026-06-15" />
    </div>
  );
}

const STEPS = [
  { name: 'findOrder', title: 'Find order', input: { order: 'NL-1042' }, output: { customer: 'Maja Lindqvist' }, duration: 640 },
  { name: 'checkStock', title: 'Check stock', input: { product: 'Shell jacket' }, output: { inStock: 4 }, duration: 1200 },
  { name: 'draftEmail', title: 'Draft email', input: { to: 'maja@nordlund.example' }, output: 'Your new jacket ships on Monday.', duration: 1500 },
];

function Assistant() {
  const [done, setDone] = useState(STEPS.length);
  const [decision, setDecision] = useState<ApprovalDecision | null>(null);
  const isWorking = done < STEPS.length;
  useEffect(() => {
    if (!isWorking) return;
    const timer = setTimeout(() => setDone(done + 1), STEPS[done]?.duration);
    return () => clearTimeout(timer);
  }, [done, isWorking]);

  const parts = STEPS.slice(0, done + 1).map(
    ({ name, title, input, output, duration }, index): ToolPart => ({
      type: `tool-${name}`,
      toolCallId: name,
      title,
      input,
      state: index < done ? 'output-available' : 'input-available',
      output: index < done ? output : undefined,
      duration: index < done ? duration : undefined,
    }),
  );
  return (
    <div className="grid content-start gap-4 p-6">
      <Message from="user">
        <MessageContent>Maja wants the black shell jacket. Do we have it?</MessageContent>
      </Message>
      <ToolCallGroup parts={parts} />
      {isWorking ? null : (
        <Message from="assistant">
          <MessageContent>Four in stock. I wrote her a reply.</MessageContent>
        </Message>
      )}
      {isWorking ? null : (
        <Approval title="Send the reply to Maja" decision={decision} onDecision={setDecision}>
          <ApprovalActions approveLabel="Send email" />
        </Approval>
      )}
      <Button
        size="sm"
        variant="ghost"
        className="justify-self-start"
        disabled={isWorking}
        focusableWhenDisabled
        onClick={() => {
          setDecision(null);
          setDone(0);
        }}
      >
        Ask again
      </Button>
    </div>
  );
}

/** The cut at the size of a page: three times as wide as the one in a control. */
function Cut(props: ResizableHandleProps) {
  return (
    <ResizableHandle
      className="basis-[calc(var(--cut)*3)] aria-[orientation=horizontal]:h-[calc(var(--cut)*3)] aria-[orientation=vertical]:w-[calc(var(--cut)*3)]"
      {...props}
    />
  );
}

/** One block with six working pieces in it. The cuts between them can be dragged. */
export function HeroBlock() {
  return (
    <>
      <div className="h-[46rem] max-lg:hidden">
      <ResizablePanelGroup className="rounded-t-3xl rounded-b-lg">
        <ResizablePanel defaultSize="27%" minSize={300}>
          <ResizablePanelGroup orientation="vertical">
            <ResizablePanel defaultSize="54%" minSize={330}>
              <Holiday />
            </ResizablePanel>
            <Cut aria-label="Resize the calendar" />
            <ResizablePanel minSize={180}>
              <PackingList />
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
        <Cut withHandle aria-label="Resize the first column" />
        <ResizablePanel defaultSize="44%" minSize={320}>
          <ResizablePanelGroup orientation="vertical">
            <ResizablePanel defaultSize="46%" minSize={240}>
              <Sales />
            </ResizablePanel>
            <Cut aria-label="Resize sales" />
            <ResizablePanel minSize={200}>
              <Assistant />
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
        <Cut withHandle aria-label="Resize the last column" />
        <ResizablePanel minSize={260}>
          <ResizablePanelGroup orientation="vertical">
            <ResizablePanel defaultSize="58%" minSize={330}>
              <NewOrder />
            </ResizablePanel>
            <Cut aria-label="Resize the order form" />
            <ResizablePanel minSize={180}>
              <Orders />
            </ResizablePanel>
          </ResizablePanelGroup>
        </ResizablePanel>
      </ResizablePanelGroup>
      </div>

      <div className="grid page-cut md:grid-cols-2 lg:hidden">
        <section aria-label="Sales" className="page-piece rounded-t-3xl md:col-span-2">
          <Sales />
        </section>
        <section aria-label="Assistant" className="page-piece">
          <Assistant />
        </section>
        <section aria-label="Packing order" className="page-piece">
          <PackingList />
        </section>
      </div>
    </>
  );
}
