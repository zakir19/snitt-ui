import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from '@snitt-ui/react/pagination';

export default function PaginationParts() {
  return (
    <Pagination aria-label="Invoices">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious href="#newer">Newer</PaginationPrevious>
        </PaginationItem>
        <PaginationItem>
          <PaginationNext href="#older">Older</PaginationNext>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
