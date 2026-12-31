import { CodeBlock } from '@snitt-ui/react/code-block';

const code = [
  'name,size,colour,stock',
  ...Array.from({ length: 40 }, (_, index) => `Fjäll rain jacket,${['S', 'M', 'L', 'XL'][index % 4]},green,${(index * 7) % 23}`),
].join('\n');

export default function CodeBlockLong() {
  return <CodeBlock code={code} filename="stock-count.csv" maxLines={6} showLineNumbers />;
}
