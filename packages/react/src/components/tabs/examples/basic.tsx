import { Tabs, TabsContent, TabsList, TabsTrigger } from '@snitt-ui/react/tabs';

export default function TabsBasic() {
  return (
    <Tabs defaultValue="overview" className="w-full max-w-sm">
      <TabsList aria-label="Maja Lindqvist">
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="orders">Orders</TabsTrigger>
        <TabsTrigger value="notes">Notes</TabsTrigger>
      </TabsList>
      <TabsContent value="overview">Customer since 2023. Lives in Östersund and prefers email.</TabsContent>
      <TabsContent value="orders">Three orders this year. The latest is a shell jacket, sent on Monday.</TabsContent>
      <TabsContent value="notes">Asked for a larger size of the wool base layer when it is back.</TabsContent>
    </Tabs>
  );
}
