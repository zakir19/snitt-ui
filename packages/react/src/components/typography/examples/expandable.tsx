import { ExpandableText, Heading } from '@snitt-ui/react/typography';

export default function TypographyExpandable() {
  return (
    <div className="grid w-full max-w-sm gap-2">
      <Heading level={3} size="default">
        Review from Noor Haddad
      </Heading>
      <ExpandableText lines={2} size="sm">
        I wore the parka every day through a wet February and stayed dry, even on the bike. The hood stays up in wind and
        the pockets take a phone with gloves on. The sleeves run a little long, so try it on over a jumper before you
        decide on a size.
      </ExpandableText>
    </div>
  );
}
