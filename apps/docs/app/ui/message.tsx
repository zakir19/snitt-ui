import { Link } from 'react-router';
import type { ReactNode } from 'react';
import { LinkButton } from '@snitt-ui/react/button';

export function Message({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid justify-items-start gap-4">
      <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
      <p className="max-w-prose text-muted-foreground">{children}</p>
      <LinkButton render={<Link to="/components" />}>See all components</LinkButton>
    </div>
  );
}
