import { HoldButton } from '@snitt-ui/react/hold-button';

export default function HoldButtonDuration() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <HoldButton size="sm" duration={900} doneLabel="Removed">
        Remove tag
      </HoldButton>
      <HoldButton size="lg" duration={2500} doneLabel="Shop closed" resetAfter={4000}>
        Hold to close the shop
      </HoldButton>
    </div>
  );
}
