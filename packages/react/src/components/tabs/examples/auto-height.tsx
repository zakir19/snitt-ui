import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@snitt-ui/react/tabs';

export default function TabsAutoHeight() {
  return (
    <Tabs defaultValue="details" className="w-full max-w-sm rounded-xl bg-card p-4 text-card-foreground">
      <TabsList aria-label="Product">
        <TabsTrigger value="details">Details</TabsTrigger>
        <TabsTrigger value="care">Care</TabsTrigger>
        <TabsTrigger value="stock">Stock</TabsTrigger>
      </TabsList>
      <AutoHeight>
        <TabsContent value="details">A three layer shell jacket for wet days above the tree line.</TabsContent>
        <TabsContent value="care" className="grid gap-2">
          <p>Wash at 30 degrees with the zips closed.</p>
          <p>Use a detergent without softener, and rinse twice.</p>
          <p>Tumble dry on low to bring the water repellence back.</p>
          <p>Reproof it once a season if water stops beading.</p>
        </TabsContent>
        <TabsContent value="stock">42 in the warehouse, 6 in the shop.</TabsContent>
      </AutoHeight>
    </Tabs>
  );
}
