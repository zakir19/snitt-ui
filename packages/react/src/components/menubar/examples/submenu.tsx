import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from '@snitt-ui/react/menubar';

export default function MenubarSubmenu() {
  return (
    <Menubar aria-label="Orders">
      <MenubarMenu>
        <MenubarTrigger>Order</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>Mark as packed</MenubarItem>
          <MenubarSub>
            <MenubarSubTrigger>Export</MenubarSubTrigger>
            <MenubarSubContent>
              <MenubarItem>Packing slip</MenubarItem>
              <MenubarItem>Invoice</MenubarItem>
            </MenubarSubContent>
          </MenubarSub>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu disabled>
        <MenubarTrigger>Returns</MenubarTrigger>
      </MenubarMenu>
    </Menubar>
  );
}
