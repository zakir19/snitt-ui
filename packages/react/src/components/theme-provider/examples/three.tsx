'use client';

import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { ThemeProvider, useTheme, type ThemeSetting } from '@snitt-ui/react/theme-provider';

function Choice() {
  const { theme, setTheme } = useTheme();
  return (
    <SegmentedControl value={theme} onValueChange={(value) => setTheme(value as ThemeSetting)} aria-label="Theme">
      <SegmentedControlItem value="light">Light</SegmentedControlItem>
      <SegmentedControlItem value="dark">Dark</SegmentedControlItem>
      <SegmentedControlItem value="system">System</SegmentedControlItem>
    </SegmentedControl>
  );
}

export default function ThemeProviderThree() {
  return (
    <ThemeProvider>
      <Choice />
    </ThemeProvider>
  );
}
