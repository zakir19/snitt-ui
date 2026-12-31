import { Tabs, TabsContent, TabsCount, TabsList, TabsTrigger } from '@snitt-ui/react/tabs';
import { PackageIcon, ReceiptTextIcon, Undo2Icon } from 'lucide-react';

export default function TabsLine() {
  return (
    <Tabs defaultValue="open" className="w-full max-w-lg">
      <TabsList variant="line" aria-label="Orders">
        <TabsTrigger value="open">
          <PackageIcon aria-hidden="true" />
          Open <TabsCount>12</TabsCount>
        </TabsTrigger>
        <TabsTrigger value="invoiced">
          <ReceiptTextIcon aria-hidden="true" />
          Invoiced
        </TabsTrigger>
        <TabsTrigger value="returns">
          <Undo2Icon aria-hidden="true" />
          Returns <TabsCount>2</TabsCount>
        </TabsTrigger>
        <TabsTrigger value="archive" disabled>
          Archive
        </TabsTrigger>
      </TabsList>
      <TabsContent value="open">Twelve orders are waiting to be packed.</TabsContent>
      <TabsContent value="invoiced">Every invoice from June has been paid.</TabsContent>
      <TabsContent value="returns">Two returns arrived this morning.</TabsContent>
      <TabsContent value="archive">Older orders.</TabsContent>
    </Tabs>
  );
}
