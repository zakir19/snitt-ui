import { Badge } from '@snitt-ui/react/badge';

const tones = ['neutral', 'primary', 'success', 'warning', 'info', 'destructive'] as const;
const names = { neutral: 'Draft', primary: 'New', success: 'Paid', warning: 'Low stock', info: 'Preorder', destructive: 'Overdue' };

export default function BadgeVariants() {
  return (
    <div className="flex flex-col gap-2">
      {(['solid', 'soft', 'outline'] as const).map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-2">
          {tones.map((tone) => (
            <Badge key={tone} tone={tone} variant={variant}>
              {names[tone]}
            </Badge>
          ))}
        </div>
      ))}
    </div>
  );
}
