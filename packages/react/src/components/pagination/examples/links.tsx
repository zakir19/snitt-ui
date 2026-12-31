import { PaginationBar } from '@snitt-ui/react/pagination';

export default function PaginationLinks() {
  return <PaginationBar defaultPage={1} pageCount={5} getHref={(page) => `#page-${page}`} />;
}
