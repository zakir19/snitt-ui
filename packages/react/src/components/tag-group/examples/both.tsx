import { Tag, TagGroup } from '@snitt-ui/react/tag-group';
import { useState } from 'react';

export default function TagGroupBoth() {
  const [views, setViews] = useState(['Sweden', 'Norway', 'Denmark']);
  return (
    <TagGroup
      aria-label="Saved markets"
      selectionMode="single"
      defaultValue={['Sweden']}
      onRemove={(value) => setViews(views.filter((view) => view !== value))}
    >
      {views.map((view) => (
        <Tag key={view} value={view}>
          {view}
        </Tag>
      ))}
    </TagGroup>
  );
}
