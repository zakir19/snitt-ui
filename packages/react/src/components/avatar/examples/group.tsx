import { Avatar, AvatarGroup, AvatarGroupCount, AvatarImage } from '@snitt-ui/react/avatar';

const portrait = (skin: string, back: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" fill="${back}"/><circle cx="48" cy="38" r="18" fill="${skin}"/><path d="M14 96c0-22 15-33 34-33s34 11 34 33z" fill="${skin}"/></svg>`,
  )}`;

export default function AvatarGroupExample() {
  return (
    <AvatarGroup aria-label="People packing order 1042" size="lg">
      <Avatar name="Maja Lindqvist">
        <AvatarImage src={portrait('peachpuff', 'darkslategray')} />
      </Avatar>
      <Avatar name="Aksel Berg" />
      <Avatar name="Noor Haddad">
        <AvatarImage src={portrait('sienna', 'burlywood')} />
      </Avatar>
      <Avatar name="Jonas Ek" />
      <AvatarGroupCount count={5} />
    </AvatarGroup>
  );
}
