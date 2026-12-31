import { Avatar, AvatarBadge, AvatarImage } from '@snitt-ui/react/avatar';
import { CheckIcon } from 'lucide-react';

const portrait = (skin: string, back: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" fill="${back}"/><circle cx="48" cy="38" r="18" fill="${skin}"/><path d="M14 96c0-22 15-33 34-33s34 11 34 33z" fill="${skin}"/></svg>`,
  )}`;

export default function AvatarStatus() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar name="Maja Lindqvist" size="lg">
        <AvatarImage src={portrait('peachpuff', 'darkslategray')} />
        <AvatarBadge status="online" />
      </Avatar>
      <Avatar name="Aksel Berg" size="lg">
        <AvatarBadge status="away" />
      </Avatar>
      <Avatar name="Noor Haddad" size="lg">
        <AvatarImage src={portrait('sienna', 'burlywood')} />
        <AvatarBadge status="busy" />
      </Avatar>
      <Avatar name="Jonas Ek" size="lg">
        <AvatarBadge status="offline" />
      </Avatar>
      <Avatar name="Elin Sund" size="lg">
        <AvatarBadge role="img" aria-label="Verified">
          <CheckIcon aria-hidden="true" />
        </AvatarBadge>
      </Avatar>
    </div>
  );
}
