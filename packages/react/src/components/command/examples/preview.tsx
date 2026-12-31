import { Command, CommandBody, CommandEmpty, CommandInput, CommandList, CommandPreview, type CommandEntry } from '@snitt-ui/react/command';

const products: CommandEntry[] = [
  { value: 'jacket', label: 'Storm jacket', group: 'Jackets', description: '2 190 kr' },
  { value: 'anorak', label: 'Wind anorak', group: 'Jackets', description: '1 490 kr' },
  { value: 'boots', label: 'Trail boots', group: 'Footwear', description: '1 890 kr' },
  { value: 'socks', label: 'Wool socks', group: 'Footwear', description: '149 kr' },
  { value: 'pack', label: 'Day pack 22 litres', group: 'Bags', description: '890 kr' },
];

const stock: Record<string, string> = {
  jacket: '14 in stock. Waterproof shell in three layers.',
  anorak: '3 in stock. Light, packs into its own pocket.',
  boots: '22 in stock. Leather with a grippy sole.',
  socks: '180 in stock. Merino, sold in pairs.',
  pack: 'Sold out. More arrive in week 3.',
};

export default function CommandPreviewExample() {
  return (
    <Command items={products} className="max-w-xl rounded-2xl border border-transparent bg-popover shadow-lg [--command-height:16rem]">
      <CommandInput placeholder="Find a product…" />
      <CommandBody>
        <CommandList />
        <CommandEmpty />
        <CommandPreview>
          {(product) => (
            <div className="grid gap-2">
              <p className="font-semibold">{product.label}</p>
              <p className="text-muted-foreground">{stock[product.value]}</p>
              <p className="tabular-nums">{product.description}</p>
            </div>
          )}
        </CommandPreview>
      </CommandBody>
    </Command>
  );
}
