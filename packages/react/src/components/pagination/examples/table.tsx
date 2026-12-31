import { PaginationBar, PaginationPageSize } from '@snitt-ui/react/pagination';
import { useState } from 'react';

const total = 243;

export default function PaginationTable() {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const first = (page - 1) * size + 1;
  return (
    <div className="grid w-full justify-items-center gap-3">
      <p className="text-sm text-muted-foreground">
        Orders {first} to {Math.min(total, page * size)} of {total}
      </p>
      <PaginationBar page={page} pageCount={Math.ceil(total / size)} onPageChange={setPage} />
      <PaginationPageSize
        value={size}
        options={[10, 20, 50]}
        onValueChange={(next) => {
          setSize(next);
          setPage(1);
        }}
      />
    </div>
  );
}
