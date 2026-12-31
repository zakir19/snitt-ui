import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@snitt-ui/react/description-list';

export default function DescriptionListBasic() {
  return (
    <DescriptionList className="max-w-lg">
      <DescriptionTerm>Customer</DescriptionTerm>
      <DescriptionDetails>Maja Lindqvist</DescriptionDetails>
      <DescriptionTerm>Email</DescriptionTerm>
      <DescriptionDetails>maja.lindqvist@nordlund.example</DescriptionDetails>
      <DescriptionTerm>Delivery address</DescriptionTerm>
      <DescriptionDetails>Storgatan 14</DescriptionDetails>
      <DescriptionDetails>903 26 Umeå, Sweden</DescriptionDetails>
      <DescriptionTerm>Total</DescriptionTerm>
      <DescriptionDetails>2 480 kr</DescriptionDetails>
    </DescriptionList>
  );
}
