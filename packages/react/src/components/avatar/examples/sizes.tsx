import { Avatar } from '@snitt-ui/react/avatar';

export default function AvatarSizes() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {(['xs', 'sm', 'default', 'lg', 'xl'] as const).map((size) => (
        <Avatar key={size} size={size} name="Maja Lindqvist" />
      ))}
      <Avatar aria-label="Unknown customer" role="img" />
    </div>
  );
}
