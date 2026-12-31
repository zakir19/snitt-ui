import { LinkButton } from '@snitt/react/button';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from '@snitt/react/empty';

export default function EmptyNotFound() {
  return (
    <Empty>
      <EmptyMedia>
        <EmptyArt name="lost" />
      </EmptyMedia>
      <EmptyTitle>Page not found</EmptyTitle>
      <EmptyDescription>This product may have been removed from the shop.</EmptyDescription>
      <EmptyActions>
        <LinkButton variant="outline" href="#products">
          Go to products
        </LinkButton>
      </EmptyActions>
    </Empty>
  );
}
