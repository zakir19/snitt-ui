import { Tabs, TabsContent, TabsList, TabsTrigger } from '@snitt-ui/react/tabs';

const categories = ['Shell jackets', 'Fleece', 'Base layers', 'Trousers', 'Boots', 'Backpacks', 'Tents', 'Sleeping bags'];

export default function TabsOverflow() {
  return (
    <Tabs defaultValue={categories[0]} className="w-full max-w-sm">
      <TabsList aria-label="Category">
        {categories.map((category) => (
          <TabsTrigger key={category} value={category}>
            {category}
          </TabsTrigger>
        ))}
      </TabsList>
      {categories.map((category) => (
        <TabsContent key={category} value={category}>
          Everything we sell under {category.toLowerCase()}.
        </TabsContent>
      ))}
    </Tabs>
  );
}
