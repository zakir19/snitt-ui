import { Source, Sources, SourcesList, SourcesTrigger, type SourceData } from '@snitt-ui/react/sources';

const sources: SourceData[] = [
  { sourceId: 'a', title: 'Returns and exchanges', url: 'https://nordlund.example/help/returns' },
  { sourceId: 'b', title: 'Caring for shell jackets', url: 'https://nordlund.example/guides/shell-care' },
  { sourceId: 'c', title: 'Size guide for jackets and trousers, spring and autumn collections', url: 'https://nordlund.example/guides/sizes' },
];

export default function SourcesListExample() {
  return (
    <Sources className="w-full max-w-md" defaultOpen>
      <SourcesTrigger count={sources.length} />
      <SourcesList>
        {sources.map((source, index) => (
          <Source key={source.sourceId} index={index + 1} source={source} />
        ))}
      </SourcesList>
    </Sources>
  );
}
