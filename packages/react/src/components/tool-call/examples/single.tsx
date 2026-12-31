import { ToolCall, type ToolPart, type ToolRenderers } from '@snitt-ui/react/tool-call';

const part: ToolPart = {
  type: 'tool-searchProducts',
  toolCallId: 'call-1',
  state: 'output-available',
  input: { query: 'wool socks', limit: 3 },
  output: ['Skog wool socks', 'Skog wool liner socks', 'Berg hiking socks'],
  duration: 420,
};

const renderers: ToolRenderers = {
  searchProducts: {
    title: 'Search products',
    output: (output) => (
      <ul className="grid gap-1">
        {(output as string[]).map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    ),
  },
};

export default function ToolCallSingle() {
  return <ToolCall className="w-full max-w-md" part={part} renderers={renderers} defaultOpen />;
}
