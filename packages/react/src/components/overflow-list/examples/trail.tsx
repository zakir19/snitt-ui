import { ChevronRightIcon } from 'lucide-react';
import { DropdownMenuLinkItem } from '@snitt-ui/react/dropdown-menu';
import { OverflowList, OverflowListItem } from '@snitt-ui/react/overflow-list';

const trail = ['Catalogue', 'Outdoor clothes', 'Jackets', 'Shell jackets', 'Storm shell 3L'];

export default function OverflowListTrail() {
  return (
    <nav aria-label="Where you are" className="w-full max-w-sm min-w-0 text-sm">
      <OverflowList collapse="middle" role="list">
        {trail.map((page, index) => {
          const last = index === trail.length - 1;
          return (
            <OverflowListItem key={page} menu={<DropdownMenuLinkItem href="#page">{page}</DropdownMenuLinkItem>}>
              {last ? (
                <span aria-current="page" className="min-w-0 truncate rounded-loose bg-foreground px-3 py-1 font-medium text-background">
                  {page}
                </span>
              ) : (
                <>
                  <a href="#page" className="sn-focus rounded-md px-2 py-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground">
                    {page}
                  </a>
                  <ChevronRightIcon aria-hidden="true" className="size-3.5 text-muted-foreground rtl:-scale-x-100" />
                </>
              )}
            </OverflowListItem>
          );
        })}
      </OverflowList>
    </nav>
  );
}
