import { Sparkline } from '@snitt-ui/react/sparkline';

export default function Example() {
  return (
    <div className="flex items-center justify-between gap-6 rounded-xl bg-card px-5 py-4 text-card-foreground">
      <div>
        <div className="text-sm text-muted-foreground">Orders today</div>
        <div className="text-3xl font-semibold tracking-tight">64</div>
      </div>
      <Sparkline label="Orders, last 14 days" data={[31, 28, 40, 37, 45, 52, 33, 29, 44, 49, 47, 58, 55, 64]} className="h-10 w-32" />
    </div>
  );
}
