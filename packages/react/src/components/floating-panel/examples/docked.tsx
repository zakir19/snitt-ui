import { Button } from '@snitt-ui/react/button';
import {
  FloatingPanel,
  FloatingPanelArrange,
  FloatingPanelBody,
  FloatingPanelClose,
  FloatingPanelContent,
  FloatingPanelHeader,
  FloatingPanelTitle,
  FloatingPanelTrigger,
  type FloatingPanelLayout,
} from '@snitt-ui/react/floating-panel';
import { useState } from 'react';

const stock = [
  ['Shell jacket', 14],
  ['Down parka', 3],
  ['Wool base layer', 41],
  ['Hiking trousers', 9],
  ['Rain cape', 0],
  ['Day pack', 22],
] as const;

export default function FloatingPanelDocked() {
  const [layout, setLayout] = useState<FloatingPanelLayout>({ x: 16, y: 16, width: 280, height: 320, dock: 'right' });

  return (
    <div className="grid justify-items-center gap-2">
      <FloatingPanel layout={layout} onLayoutChange={setLayout}>
        <FloatingPanelTrigger render={<Button variant="outline">Stock</Button>} />
        <FloatingPanelContent>
          <FloatingPanelHeader>
            <FloatingPanelTitle>Stock in Stockholm</FloatingPanelTitle>
            <FloatingPanelArrange />
            <FloatingPanelClose />
          </FloatingPanelHeader>
          <FloatingPanelBody>
            <dl className="grid gap-2">
              {stock.map(([name, count]) => (
                <div key={name} className="flex justify-between gap-3">
                  <dt className="truncate">{name}</dt>
                  <dd className="tabular-nums">{count}</dd>
                </div>
              ))}
            </dl>
          </FloatingPanelBody>
        </FloatingPanelContent>
      </FloatingPanel>
      <p className="text-sm text-muted-foreground">{layout.dock ? `Docked ${layout.dock}` : 'Floating'}</p>
    </div>
  );
}
