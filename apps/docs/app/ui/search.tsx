import { createContext, use, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Command, CommandDialog, CommandEmpty, CommandFooter, CommandInput, CommandList, type CommandEntry } from '@snitt-ui/react/command';
import { useTheme } from '@snitt-ui/react/theme-provider';
import type { SiteData } from '../routes/site.tsx';

const SearchContext = createContext<{ openSearch: () => void }>({ openSearch: () => undefined });
export const useSearch = () => use(SearchContext);

const PAGES = [
  { to: '/components', title: 'All components', words: ['index', 'list'] },
  { to: '/pieces', title: 'Pieces', words: ['animations', 'effects', 'text', 'backgrounds', 'charts', 'gallery'] },
  { to: '/blocks', title: 'Blocks', words: ['templates', 'pages', 'examples'] },
  { to: '/themes', title: 'Theme builder', words: ['colours', 'colors', 'brand', 'radius'] },
  { to: '/motion', title: 'Motion', words: ['animation', 'springs'] },
];

/** Finds any page, also by the names other libraries use. */
export function SearchProvider({ data, children }: { data: SiteData; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { resolvedTheme, setTheme } = useTheme();

  const entries = useMemo((): CommandEntry[] => {
    const titleOf = new Map(data.categories.map(({ key, title }) => [key, title]));
    return [
      ...data.components.map(({ name, title, category, aliases }) => ({
        value: `/components/${name}`,
        label: title,
        group: 'Components',
        keywords: [...aliases, titleOf.get(category) ?? ''],
      })),
      ...data.blocks.map(({ name, title }) => ({ value: `/blocks/${name}`, label: title, group: 'Blocks', keywords: ['template', 'page', 'screen'] })),
      ...data.guides.map(({ name, title, summary }) => ({ value: `/docs/${name}`, label: title, group: 'Guides', keywords: [summary] })),
      ...PAGES.map(({ to, title, words }) => ({ value: to, label: title, group: 'Pages', keywords: words })),
    ];
  }, [data]);

  const items = [
    ...entries,
    {
      value: 'theme',
      label: resolvedTheme === 'dark' ? 'Use the light theme' : 'Use the dark theme',
      group: 'This site',
      keywords: ['dark mode', 'light mode'],
      onSelect: () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark'),
    },
  ];

  return (
    <SearchContext value={useMemo(() => ({ openSearch: () => setOpen(true) }), [])}>
      {children}
      <CommandDialog open={open} onOpenChange={setOpen} title="Search">
        <Command
          items={items}
          onRun={({ value }) => {
            if (value.startsWith('/')) void navigate(value);
            setOpen(false);
          }}
        >
          <CommandInput placeholder="Search components and guides" />
          <CommandList />
          <CommandEmpty />
          <CommandFooter />
        </Command>
      </CommandDialog>
    </SearchContext>
  );
}
