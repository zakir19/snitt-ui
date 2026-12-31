import { Tabs, TabsContent, TabsList, TabsTrigger } from '@snitt-ui/react/tabs';

export default function TabsVertical() {
  return (
    <Tabs defaultValue="profile" orientation="vertical" className="w-full max-w-md">
      <TabsList aria-label="Settings">
        <TabsTrigger value="profile">Profile</TabsTrigger>
        <TabsTrigger value="shipping">Shipping</TabsTrigger>
        <TabsTrigger value="payments">Payments</TabsTrigger>
        <TabsTrigger value="staff">Staff</TabsTrigger>
      </TabsList>
      <TabsContent value="profile">Your name and the email address customers reply to.</TabsContent>
      <TabsContent value="shipping">Carriers, prices and the warehouse address.</TabsContent>
      <TabsContent value="payments">Where the money goes and when.</TabsContent>
      <TabsContent value="staff">Maja, Aksel, Noor and Jonas.</TabsContent>
    </Tabs>
  );
}
