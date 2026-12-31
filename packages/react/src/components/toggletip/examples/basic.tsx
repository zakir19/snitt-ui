import { Toggletip, ToggletipContent, ToggletipTrigger } from '@snitt-ui/react/toggletip';

export default function ToggletipBasic() {
  return (
    <p className="pt-20 text-center text-sm">
      Total 2 733 kr including VAT{' '}
      <Toggletip>
        <ToggletipTrigger aria-label="About VAT" />
        <ToggletipContent>VAT is 25 % in Sweden. It is already part of the price.</ToggletipContent>
      </Toggletip>
    </p>
  );
}
