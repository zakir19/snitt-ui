import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Theme provider',
  category: 'utilities',
  summary: 'Light, dark and system themes without a flash, and a theme for one part of a page.',
  aliases: ['ModeToggle', 'DarkModeToggle', 'ColorModeToggle', 'ThemeSwitcher', 'next-themes'],
  anatomy: `<ThemeProvider>
  <ThemeToggle />
  <Theme brand="#0f766e">…</Theme>
</ThemeProvider>`,
  parts: ['ThemeProvider', 'ThemeScript', 'ThemeToggle', 'Theme'],
  motion:
    'The sun turns into a moon and the new theme crosses the page like a blade, from the side of the button.',
  examples: [
    { id: 'basic', title: 'Light and dark', description: 'Pressed with a pointer, the new theme wipes across the page from the button.' },
    { id: 'three', title: 'With system', description: 'Use `useTheme` to build your own control.' },
    { id: 'scoped', title: 'One part of the page', description: 'Another brand colour and tighter corners, checked for contrast by the theme engine.' },
  ],
  keyboard: [{ keys: ['Enter', 'Space'], does: 'Switches the theme at once, without the wipe.' }],
  accessibility: {
    handled: [
      'The toggle says whether the dark theme is on.',
      'With reduced motion there is no wipe.',
      'Sets `color-scheme`, so scrollbars and native controls follow.',
    ],
    yours: ['Add `suppressHydrationWarning` to `<html>`, because the script changes its class before React starts.'],
  },
  usage: {
    use: ['The top of an app. `Theme` for a preview or a section with another brand.'],
    avoid: ['Two providers on one page. Use `Theme` for the inner part.'],
  },
  related: ['button', 'segmented-control'],
});
