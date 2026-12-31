import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Locale provider',
  category: 'utilities',
  summary: 'Sets language, reading direction and built-in texts for every component inside it.',
  aliases: ['I18nProvider', 'DirectionProvider', 'ConfigProvider', 'IntlProvider'],
  anatomy: `<LocaleProvider locale="sv-SE" labels={swedish}>
  <App />
</LocaleProvider>`,
  parts: ['LocaleProvider'],
  motion:
    'It has no look of its own. Movement that has a direction mirrors with the language.',
  examples: [
    {
      id: 'basic',
      title: 'Formats and direction',
      description: 'Read the locale with `useLocale` to format your own values the same way the components do.',
    },
  ],
  accessibility: {
    handled: ['Arrow keys, sliders, menus and carousels follow the reading direction.'],
    yours: ['Set `lang` and `dir` on the `<html>` element too. Screen readers and the browser read those.'],
  },
  related: ['theme-provider'],
});
