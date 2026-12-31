import { Link } from '@snitt-ui/react/link';

export default function LinkExternal() {
  return (
    <div className="grid justify-items-start gap-2 text-sm">
      <p>
        Parcels are tracked by <Link href="https://carrier.example/track">the carrier</Link>.
      </p>
      <Link variant="standalone" href="https://nordlund.example/press" target="_blank">
        Press kit
      </Link>
    </div>
  );
}
