import { Tag, TagGroup } from '@snitt-ui/react/tag-group';

export default function TagGroupFilters() {
  return (
    <TagGroup aria-label="Filter orders" selectionMode="multiple" defaultValue={['unpaid']}>
      <Tag value="unpaid">Unpaid</Tag>
      <Tag value="unshipped">Not shipped</Tag>
      <Tag value="returns">Returns</Tag>
      <Tag value="gift">Gift wrapped</Tag>
      <Tag value="wholesale" disabled>
        Wholesale
      </Tag>
    </TagGroup>
  );
}
