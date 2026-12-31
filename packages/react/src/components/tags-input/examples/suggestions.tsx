import { TagsInput } from '@snitt-ui/react/tags-input';

const materials = ['Merino wool', 'Organic cotton', 'Recycled polyester', 'Linen', 'Down', 'Gore-Tex', 'Leather'];

export default function SuggestedTagsInput() {
  return (
    <div className="w-full max-w-sm">
      <TagsInput aria-label="Materials" suggestions={materials} defaultValue={['Merino wool']} placeholder="Add a material" />
    </div>
  );
}
