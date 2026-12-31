'use client';

import { Columns3Icon, DownloadIcon, Rows3Icon, XIcon } from 'lucide-react';
import { fillLabel } from '../../lib/labels.ts';
import { Button } from '../button/button.tsx';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../dropdown-menu/dropdown-menu.tsx';
import { useLocale } from '../locale-provider/locale-provider.tsx';
import { SearchField } from '../search-field/search-field.tsx';
import type { DataGridLabels } from './labels.ts';
import type { DataGridState } from './state.ts';

export interface ToolbarProps {
  search: string;
  onSearch: (value: string) => void;
  columns: { id: string; header: string; visible: boolean; hideable: boolean }[];
  onVisible: (id: string, visible: boolean) => void;
  grouping: { id: string; header: string }[];
  onUngroup: (id: string) => void;
  filtered: boolean;
  onClearFilters: () => void;
  density: DataGridState['density'];
  onDensity: (density: DataGridState['density']) => void;
  onExport: () => void;
  labels: DataGridLabels;
  children: React.ReactNode;
}

/** Search, the columns, the row height and the export, above the grid. */
export function Toolbar({
  search,
  onSearch,
  columns,
  onVisible,
  grouping,
  onUngroup,
  filtered,
  onClearFilters,
  density,
  onDensity,
  onExport,
  labels,
  children,
}: ToolbarProps) {
  const locale = useLocale();
  return (
    <div data-slot="data-grid-toolbar" className="flex flex-wrap items-center gap-2">
      <SearchField
        size="sm"
        aria-label={labels.search}
        placeholder={labels.search}
        value={search}
        onValueChange={onSearch}
        className="w-full sm:w-64"
      />
      {grouping.map((group) => (
        <Button key={group.id} variant="soft" size="sm" aria-label={fillLabel(locale, labels.ungroupNamed, { name: group.header })} onClick={() => onUngroup(group.id)}>
          {group.header}
          <XIcon aria-hidden="true" />
        </Button>
      ))}
      {filtered ? (
        <Button variant="ghost" size="sm" onClick={onClearFilters}>
          {labels.clearFilters}
        </Button>
      ) : null}
      <div className="ms-auto flex flex-wrap items-center gap-2">
        {children}
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
            <Columns3Icon aria-hidden="true" />
            {labels.columns}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {columns.map((column) => (
              <DropdownMenuCheckboxItem
                key={column.id}
                checked={column.visible}
                disabled={!column.hideable}
                closeOnClick={false}
                onCheckedChange={(checked) => onVisible(column.id, checked)}
              >
                {column.header}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="outline" size="icon-sm" aria-label={labels.density} />}>
            <Rows3Icon aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuRadioGroup value={density} onValueChange={(value) => onDensity(value as DataGridState['density'])}>
              {(['compact', 'default', 'roomy'] as const).map((value) => (
                <DropdownMenuRadioItem key={value} value={value}>
                  {labels[value]}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="outline" size="icon-sm" aria-label={labels.export} onClick={onExport}>
          <DownloadIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
