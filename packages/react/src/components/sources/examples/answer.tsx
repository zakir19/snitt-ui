import { InlineCitation, type SourceData } from '@snitt-ui/react/sources';

const returns: SourceData = {
  sourceId: 'returns',
  title: 'Returns and exchanges',
  url: 'https://nordlund.example/help/returns',
  snippet: 'You have 30 days from delivery to send something back. Exchanges to another size are free.',
};

const care: SourceData = {
  sourceId: 'care',
  title: 'Caring for shell jackets',
  url: 'https://nordlund.example/guides/shell-care',
  snippet: 'Wash at 30 degrees and dry on low heat to bring back the water repellent finish.',
};

export default function SourcesAnswer() {
  return (
    <p className="max-w-md leading-7">
      Maja can exchange the jacket free of charge within 30 days.
      <InlineCitation index={1} source={returns} /> Washing it first is fine, as long as the finish is restored with low heat.
      <InlineCitation index={2} source={care} />
    </p>
  );
}
