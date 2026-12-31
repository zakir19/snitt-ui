import { Button } from '@snitt-ui/react/button';
import { Tag, TagGroup } from '@snitt-ui/react/tag-group';
import { useState } from 'react';

const all = ['Jackets', 'Base layers', 'Rain gear', 'Wool socks', 'Gloves'];

export default function TagGroupRemovable() {
  const [tags, setTags] = useState(all);
  return (
    <div className="flex flex-col items-start gap-3">
      <TagGroup aria-label="Product categories" onRemove={(value) => setTags(tags.filter((tag) => tag !== value))}>
        {tags.map((tag) => (
          <Tag key={tag} value={tag}>
            {tag}
          </Tag>
        ))}
      </TagGroup>
      <Button variant="ghost" size="sm" disabled={tags.length === all.length} focusableWhenDisabled onClick={() => setTags(all)}>
        Bring them back
      </Button>
    </div>
  );
}
