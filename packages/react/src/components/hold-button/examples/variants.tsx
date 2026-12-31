import { HoldButton } from '@snitt-ui/react/hold-button';

export default function HoldButtonVariants() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <HoldButton doneLabel="Order cancelled">Cancel order</HoldButton>
      <HoldButton variant="default" doneLabel="Refund sent">
        Hold to refund
      </HoldButton>
      <HoldButton variant="neutral" doneLabel="List cleared">
        Clear packing list
      </HoldButton>
      <HoldButton disabled>Delete supplier</HoldButton>
    </div>
  );
}
