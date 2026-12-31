export interface DataGridState {
  sorting: { id: string; desc: boolean }[];
  columnFilters: { id: string; value: unknown }[];
  globalFilter: string;
  pagination: { pageIndex: number; pageSize: number };
  rowSelection: Record<string, true>;
  columnVisibility: Record<string, boolean>;
  columnOrder: string[];
  columnPinning: { start: string[]; end: string[] };
  columnSizing: Record<string, number>;
  grouping: string[];
  expanded: Record<string, boolean>;
  density: 'compact' | 'default' | 'roomy';
}

export const EMPTY_STATE: DataGridState = {
  sorting: [],
  columnFilters: [],
  globalFilter: '',
  pagination: { pageIndex: 0, pageSize: Number.MAX_SAFE_INTEGER },
  rowSelection: {},
  columnVisibility: {},
  columnOrder: [],
  columnPinning: { start: [], end: [] },
  columnSizing: {},
  grouping: [],
  expanded: {},
  density: 'default',
};
