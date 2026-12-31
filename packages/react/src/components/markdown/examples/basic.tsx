import { Markdown } from '@snitt-ui/react/markdown';

const reply = `## Before the winter sale

Reorder **three products** this week. The [supplier portal](https://supplier.example/orders) takes orders until \`14:00\` on Friday.

1. Fjäll rain jacket, green
2. Wool socks, two pack
3. Head torch

- [x] Stock counted
- [ ] Order sent

| Product | Stock | Sold last week |
| --- | ---: | ---: |
| Rain jacket | 4 | 19 |
| Wool socks | 31 | 58 |

> Noor: the socks arrive on a separate pallet.

\`\`\`ts
const weeksLeft = stock / sold;
\`\`\``;

export default function MarkdownBasic() {
  return (
    <div className="mx-auto w-full max-w-xl text-sm">
      <Markdown>{reply}</Markdown>
    </div>
  );
}
