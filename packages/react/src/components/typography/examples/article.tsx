import { Heading, Text } from '@snitt-ui/react/typography';

export default function TypographyArticle() {
  return (
    <article className="grid max-w-prose gap-3">
      <Heading level={2}>Caring for waxed cotton</Heading>
      <Text size="lg" tone="muted">
        A jacket that is looked after lasts for years.
      </Text>
      <Text>
        Brush off dry mud and wipe the rest with cold water. Never use soap or a washing machine: both take the wax with
        them.
      </Text>
    </article>
  );
}
