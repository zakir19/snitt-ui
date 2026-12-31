import { ArrowUpRightIcon } from 'lucide-react';
import { LinkButton } from '@snitt-ui/react/button';

export default function ButtonAsLink() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <LinkButton href="#pricing">See pricing</LinkButton>
      <LinkButton variant="outline" href="https://react.dev" target="_blank" rel="noreferrer">
        Read the docs
        <ArrowUpRightIcon />
      </LinkButton>
    </div>
  );
}
