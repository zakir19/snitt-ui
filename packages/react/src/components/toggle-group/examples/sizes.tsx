import { ToggleGroup, ToggleGroupItem } from '@snitt-ui/react/toggle-group';

export default function ToggleGroupSizes() {
  return (
    <div className="grid justify-items-start gap-4">
      {(['sm', 'default', 'lg'] as const).map((size) => (
        <ToggleGroup key={size} multiple size={size} defaultValue={['post']} aria-label={`Delivery, ${size}`}>
          <ToggleGroupItem value="post">Post</ToggleGroupItem>
          <ToggleGroupItem value="courier">Courier</ToggleGroupItem>
          <ToggleGroupItem value="pickup" disabled>
            Pickup
          </ToggleGroupItem>
        </ToggleGroup>
      ))}
    </div>
  );
}
