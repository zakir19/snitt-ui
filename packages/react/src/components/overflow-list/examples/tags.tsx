import { Badge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { OverflowList, OverflowListCount, OverflowListItem } from '@snitt-ui/react/overflow-list';

const tags = ['Waterproof', 'Recycled', 'New for 2027', 'Lightweight', 'Unisex', 'Made in Sweden', 'Repairable'];

export default function OverflowListTags() {
  return (
    <div className="w-full max-w-sm min-w-0">
      <OverflowList
        role="list"
        aria-label="Shell jacket tags"
        more={
          <Button variant="ghost" size="xs">
            <OverflowListCount />
          </Button>
        }
      >
        {tags.map((tag) => (
          <OverflowListItem key={tag}>
            <Badge variant="soft">{tag}</Badge>
          </OverflowListItem>
        ))}
      </OverflowList>
    </div>
  );
}
