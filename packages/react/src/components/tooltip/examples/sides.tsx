import { Button } from '@snitt-ui/react/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@snitt-ui/react/tooltip';

const sides = [
  ['top', 'Above'],
  ['bottom', 'Below'],
  ['inline-start', 'Before'],
  ['inline-end', 'After'],
] as const;

export default function TooltipSides() {
  return (
    <div className="flex flex-wrap justify-center gap-2 px-20 py-10">
      {sides.map(([side, label]) => (
        <Tooltip key={side}>
          <TooltipTrigger render={<Button variant="secondary">{label}</Button>} />
          <TooltipContent side={side}>Ships from Umeå</TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}
