import { Source, Sources, SourcesList, SourcesTrigger } from '@snitt-ui/react/sources';

export default function SourcesDocuments() {
  return (
    <Sources className="w-full max-w-md">
      <SourcesTrigger count={2} />
      <SourcesList>
        <Source index={1} source={{ sourceId: 'agreement', title: 'Supplier agreement', filename: 'agreement-2026.pdf', page: 4 }} />
        <Source index={2} source={{ sourceId: 'list', filename: 'price-list-winter.xlsx' }} />
      </SourcesList>
    </Sources>
  );
}
