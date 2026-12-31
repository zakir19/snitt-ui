import { Heading, InlineCode, List, ListItem, Text } from '@snitt-ui/react/typography';

export default function TypographyLists() {
  return (
    <div className="grid max-w-md gap-3">
      <Heading level={3} size="default">
        Send a return
      </Heading>
      <List ordered>
        <ListItem>Open the order and pick the items.</ListItem>
        <ListItem>
          Choose how to send them:
          <List>
            <ListItem>PostNord service point</ListItem>
            <ListItem>Any Nordlund store</ListItem>
          </List>
        </ListItem>
        <ListItem>Put the label on the outside of the parcel.</ListItem>
      </List>
      <Text size="sm">
        The label is saved as <InlineCode>return-10482.pdf</InlineCode> in your downloads.
      </Text>
    </div>
  );
}
