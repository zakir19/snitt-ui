import { Button } from '@snitt-ui/react/button';
import { Theme } from '@snitt-ui/react/theme-provider';

export default function ThemeScoped() {
  return (
    <div className="flex w-full max-w-md flex-wrap gap-3">
      <Theme brand="#0f766e" radius={4} className="flex-1 rounded-xl bg-card p-4"> {/* lint-ok: raw-color - a brand colour is the input of the theme engine */}
        <p className="mb-3 text-sm">Outlet store</p>
        <Button>Add product</Button>
      </Theme>
      <Theme brand="#b4232c" radius={16} mode="dark" className="flex-1 rounded-xl bg-card p-4"> {/* lint-ok: raw-color - a brand colour is the input of the theme engine */}
        <p className="mb-3 text-sm">Winter campaign</p>
        <Button>Add product</Button>
      </Theme>
    </div>
  );
}
