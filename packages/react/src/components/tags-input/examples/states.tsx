import { TagsInput } from '@snitt-ui/react/tags-input';

export default function TagsInputStates() {
  return (
    <div className="grid w-full max-w-sm gap-3">
      <TagsInput aria-label="Sizes on sale" readOnly defaultValue={['S', 'M', 'L']} />
      <TagsInput aria-label="Archived tags" disabled defaultValue={['summer', 'linen']} />
      <TagsInput
        aria-label="Collections"
        defaultValue={['Autumn and winter layering for long walks in wet weather', 'Base layers', 'Shells', 'Fleece', 'Accessories', 'Footwear']}
        placeholder="Add a collection"
      />
    </div>
  );
}
