import { ThemeProvider, ThemeToggle } from '@snitt/react/theme-provider';

export default function ThemeProviderBasic() {
  return (
    <ThemeProvider>
      <ThemeToggle variant="outline" />
    </ThemeProvider>
  );
}
