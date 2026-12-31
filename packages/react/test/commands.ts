import type { BrowserCommand } from 'vitest/node';

export interface MediaOptions {
  colorScheme?: 'light' | 'dark' | null;
  contrast?: 'more' | 'no-preference' | null;
  forcedColors?: 'active' | 'none' | null;
  reducedMotion?: 'reduce' | 'no-preference' | null;
}

/** Turns on a system preference for the page under test. */
const emulateMedia: BrowserCommand<[MediaOptions]> = async ({ page }, options) => {
  await page.emulateMedia(options);
};

export const commands = { emulateMedia };

declare module 'vitest/browser' {
  interface BrowserCommands {
    emulateMedia: (options: MediaOptions) => Promise<void>;
  }
}
