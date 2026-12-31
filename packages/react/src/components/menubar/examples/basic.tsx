import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarTrigger,
} from '@snitt-ui/react/menubar';

export default function MenubarBasic() {
  return (
    <Menubar aria-label="Catalogue">
      <MenubarMenu>
        <MenubarTrigger>File</MenubarTrigger>
        <MenubarContent>
          <MenubarItem shortcut="mod+n">New product</MenubarItem>
          <MenubarItem shortcut="mod+o">Open price list</MenubarItem>
          <MenubarSeparator />
          <MenubarItem shortcut="mod+p">Print labels</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>Edit</MenubarTrigger>
        <MenubarContent>
          <MenubarItem shortcut="mod+z">Undo</MenubarItem>
          <MenubarItem shortcut="mod+shift+z">Redo</MenubarItem>
          <MenubarSeparator />
          <MenubarItem shortcut="mod+d">Duplicate</MenubarItem>
          <MenubarItem variant="destructive">Delete product</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
      <MenubarMenu>
        <MenubarTrigger>Help</MenubarTrigger>
        <MenubarContent>
          <MenubarItem>Keyboard shortcuts</MenubarItem>
          <MenubarItem>Ask Maja for help</MenubarItem>
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}
