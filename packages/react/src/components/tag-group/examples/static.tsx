import { Tag, TagGroup } from '@snitt-ui/react/tag-group';

export default function TagGroupStatic() {
  return (
    <TagGroup aria-label="Materials">
      <Tag value="wool">Merino wool</Tag>
      <Tag value="shell">Recycled shell</Tag>
      <Tag value="long">Waterproof zippers with a very long description that has to fit a narrow phone</Tag>
    </TagGroup>
  );
}
