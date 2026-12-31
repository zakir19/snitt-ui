import { Heading, Text } from '@snitt-ui/react/typography';

export default function TypographySizes() {
  return (
    <div className="grid gap-4">
      <Heading level={2} size="display">
        Winter sale
      </Heading>
      <Heading level={3} size="2xl">
        Jackets and parkas
      </Heading>
      <Heading level={4} size="lg">
        Waterproof shells
      </Heading>
      <Heading level={5} size="sm">
        Delivery and returns
      </Heading>
      <Text size="sm" tone="muted">
        Free returns within 30 days.
      </Text>
      <Text size="xs" tone="success" weight="medium">
        In stock in Malmö
      </Text>
    </div>
  );
}
