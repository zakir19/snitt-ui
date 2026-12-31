import { CodeBlock } from '@snitt-ui/react/code-block';

const code = `export function reorder(stock: number, sold: number) {
  const weeks = stock / Math.max(sold, 1);
  return weeks < 3 ? sold * 6 - stock : 0;
}`;

export default function CodeBlockBasic() {
  return <CodeBlock code={code} language="ts" filename="reorder.ts" showLineNumbers highlightLines="3" />;
}
