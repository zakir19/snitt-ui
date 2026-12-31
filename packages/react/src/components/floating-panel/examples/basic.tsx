import { Button } from '@snitt-ui/react/button';
import {
  FloatingPanel,
  FloatingPanelArrange,
  FloatingPanelBody,
  FloatingPanelClose,
  FloatingPanelContent,
  FloatingPanelHeader,
  FloatingPanelMinimize,
  FloatingPanelTitle,
  FloatingPanelTrigger,
} from '@snitt-ui/react/floating-panel';

export default function FloatingPanelBasic() {
  return (
    <FloatingPanel>
      <FloatingPanelTrigger render={<Button variant="outline">Order notes</Button>} />
      <FloatingPanelContent>
        <FloatingPanelHeader>
          <FloatingPanelTitle>Notes on order 1042</FloatingPanelTitle>
          <FloatingPanelArrange />
          <FloatingPanelMinimize />
          <FloatingPanelClose />
        </FloatingPanelHeader>
        <FloatingPanelBody>
          <ul className="grid gap-3">
            <li>
              <p className="font-medium">Maja Lindqvist</p>
              <p className="text-muted-foreground">Wants the shell jacket before Friday.</p>
            </li>
            <li>
              <p className="font-medium">Aksel Berg</p>
              <p className="text-muted-foreground">Packed the trousers. The jacket arrives from Malmö tomorrow.</p>
            </li>
          </ul>
        </FloatingPanelBody>
      </FloatingPanelContent>
    </FloatingPanel>
  );
}
