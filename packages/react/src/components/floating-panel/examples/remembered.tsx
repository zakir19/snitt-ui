import { Button } from '@snitt-ui/react/button';
import { Field, FieldLabel } from '@snitt-ui/react/field';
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
import { Textarea } from '@snitt-ui/react/textarea';

export default function FloatingPanelRemembered() {
  return (
    <FloatingPanel storageKey="nordlund-packing-note" defaultLayout={{ width: 340, height: 280 }}>
      <FloatingPanelTrigger render={<Button variant="outline">Write a packing note</Button>} />
      <FloatingPanelContent>
        <FloatingPanelHeader>
          <FloatingPanelTitle>Packing note</FloatingPanelTitle>
          <FloatingPanelArrange />
          <FloatingPanelMinimize />
          <FloatingPanelClose />
        </FloatingPanelHeader>
        <FloatingPanelBody>
          <Field>
            <FieldLabel>Note for the warehouse</FieldLabel>
            <Textarea placeholder="Fold the down parka loosely" />
          </Field>
        </FloatingPanelBody>
      </FloatingPanelContent>
    </FloatingPanel>
  );
}
