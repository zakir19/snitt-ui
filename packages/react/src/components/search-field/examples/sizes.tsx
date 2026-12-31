import { SearchField } from '@snitt-ui/react/search-field';

export default function SearchFieldSizes() {
  return (
    <div className="grid max-w-xs gap-3">
      <SearchField size="sm" aria-label="Search invoices" placeholder="Search invoices" defaultValue="2041" />
      <SearchField aria-label="Search staff" placeholder="Search staff" shortcut="/" />
      <SearchField size="lg" aria-label="Search the shop" defaultValue="Waterproof trousers for winter cycling" />
      <SearchField disabled aria-label="Search archive" placeholder="Search archive" />
    </div>
  );
}
