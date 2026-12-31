import { CodeBlock } from '@snitt-ui/react/code-block';

const code = `const shipping = {
  freeFrom: 599,
  freeFrom: 499,
  carrier: 'PostNord',
};`;

export default function CodeBlockDiff() {
  return <CodeBlock code={code} language="ts" filename="shop.config.ts" removedLines={[2]} addedLines={[3]} />;
}
