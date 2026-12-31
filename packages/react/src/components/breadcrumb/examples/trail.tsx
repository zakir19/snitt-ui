import { BreadcrumbTrail } from '@snitt-ui/react/breadcrumb';

export default function BreadcrumbTrailExample() {
  return (
    <div className="w-full max-w-xl">
      <BreadcrumbTrail
        items={[
          { label: 'Catalogue', href: '#catalogue' },
          { label: 'Outdoor clothes', href: '#outdoor' },
          { label: 'Jackets', href: '#jackets' },
          { label: 'Shell jackets', href: '#shell' },
          { label: 'Fjäll three layer shell, moss green' },
        ]}
      />
    </div>
  );
}
