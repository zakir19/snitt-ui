import { AppShell, AppShellMain, AppShellSidebar, AppShellTrigger } from '@snitt-ui/react/app-shell';

const guides = ['Washing wool', 'Waterproofing a shell', 'Packing a day pack', 'Sizing boots'];

export default function AppShellPlain() {
  return (
    <AppShell className="h-96">
      <AppShellSidebar>
        <nav aria-label="Care guides" className="grid gap-0.5 p-2 text-sm">
          {guides.map((guide, index) => (
            <a
              key={guide}
              href={`#${guide.toLowerCase().replaceAll(' ', '-')}`}
              aria-current={index === 0 ? 'page' : undefined}
              className="sn-focus rounded-lg px-2.5 py-2 aria-[current=page]:bg-foreground aria-[current=page]:text-background"
              onClick={(event) => event.preventDefault()}
            >
              {guide}
            </a>
          ))}
        </nav>
      </AppShellSidebar>
      {/* A whole app keeps the default main element. This one sits inside another page. */}
      <AppShellMain render={<div />}>
        <article className="max-w-prose p-4 text-sm leading-6">
          <div className="mb-2 flex items-center gap-2">
            <AppShellTrigger />
            <h2 className="min-w-0 truncate text-base font-semibold">Washing wool</h2>
          </div>
          <p>Air it first. Wool rarely needs water. When it does, use a cool wash with wool soap and dry it flat.</p>
          <p className="mt-3">Skip the softener. It coats the fibre, and the sweater stops breathing.</p>
        </article>
      </AppShellMain>
    </AppShell>
  );
}
