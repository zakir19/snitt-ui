import { Kbd } from '@snitt-ui/react/kbd';

export default function KbdBasic() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Kbd keys="mod+k" />
      <Kbd keys="mod+shift+p" />
      <Kbd keys="alt+arrowup" />
      <Kbd keys="escape" />
    </div>
  );
}
