import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@snitt-ui/react/description-list';

export default function DescriptionListStacked() {
  return (
    <DescriptionList layout="stacked" className="max-w-xs">
      <DescriptionTerm>Material</DescriptionTerm>
      <DescriptionDetails>Recycled polyamide, three layers</DescriptionDetails>
      <DescriptionTerm>Article number</DescriptionTerm>
      <DescriptionDetails>NL-SHELL-JACKET-ANTHRACITE-EXTRA-LARGE-2026</DescriptionDetails>
      <DescriptionTerm>Weight</DescriptionTerm>
      <DescriptionDetails>420 g</DescriptionDetails>
    </DescriptionList>
  );
}
