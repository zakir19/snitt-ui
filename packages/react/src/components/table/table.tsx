import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils.ts';
import { TableScroller } from './table-scroller.tsx';

export interface TableProps extends ComponentProps<'table'> {
  /** Keeps the column names in view while the rows scroll. Give the box a height with `containerClassName`. */
  stickyHeader?: boolean;
  /**
   * In a narrow space each row becomes a small list, with each cell's `label`
   * in front of it.
   * @default false
   */
  stack?: boolean;
  /**
   * How tall the rows are.
   * @default 'default'
   */
  density?: 'compact' | 'default' | 'roomy';
  /** Classes for the box that scrolls, such as `max-h-80`. */
  containerClassName?: string;
}

/**
 * A real HTML table in a box that scrolls sideways when it has to. The box can
 * be focused and scrolled from the keyboard only while it overflows.
 */
function Table({ stickyHeader, stack, density, containerClassName, className, ...props }: TableProps) {
  return (
    <TableScroller className={cn(stack && '[container-type:inline-size]', containerClassName)}>
      <table
        // Roles are spelled out because the phone layout changes `display`, which drops them in some browsers.
        role="table"
        data-slot="table"
        data-sticky={stickyHeader ? '' : undefined}
        data-stack={stack ? '' : undefined}
        data-density={density}
        className={cn('snitt-table w-full text-sm', className)}
        {...props}
      />
    </TableScroller>
  );
}

/** The column names. */
function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
  return <thead role="rowgroup" data-slot="table-header" className={className} {...props} />;
}

/** The rows. */
function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
  return <tbody role="rowgroup" data-slot="table-body" className={className} {...props} />;
}

/** Totals, under the rows. */
function TableFooter({ className, ...props }: ComponentProps<'tfoot'>) {
  return <tfoot role="rowgroup" data-slot="table-footer" className={className} {...props} />;
}

export interface TableRowProps extends ComponentProps<'tr'> {
  /** Marks the row as chosen. A ticked box in its first cell fills that cell. Chosen rows next to each other join into one block. */
  selected?: boolean;
  /** Colours a row that has just arrived, then lets the colour fade once. */
  highlight?: boolean;
}

/** One row. */
function TableRow({ selected, highlight, className, ...props }: TableRowProps) {
  return (
    <tr
      role="row"
      data-slot="table-row"
      data-state={selected ? 'selected' : undefined}
      data-new={highlight ? '' : undefined}
      className={className}
      {...props}
    />
  );
}

export interface TableHeadProps extends ComponentProps<'th'> {
  /** Lines the column name up with its numbers, at the end. */
  numeric?: boolean;
}

/** A column name, or with `scope="row"` the name of a row. */
function TableHead({ numeric, scope = 'col', className, ...props }: TableHeadProps) {
  return (
    <th
      role={scope === 'row' || scope === 'rowgroup' ? 'rowheader' : 'columnheader'}
      scope={scope}
      data-slot="table-head"
      data-numeric={numeric ? '' : undefined}
      className={className}
      {...props}
    />
  );
}

export interface TableCellProps extends ComponentProps<'td'> {
  /** Aligns to the end with digits of one width, so sums are easy to compare. */
  numeric?: boolean;
  /** The column name, shown in front of the value in the phone layout. */
  label?: string;
}

/** One value. */
function TableCell({ numeric, label, className, ...props }: TableCellProps) {
  return (
    <td
      role="cell"
      data-slot="table-cell"
      data-numeric={numeric ? '' : undefined}
      data-label={label}
      className={className}
      {...props}
    />
  );
}

/** Says what the table holds. It also names the scrolling box. */
function TableCaption({ className, ...props }: ComponentProps<'caption'>) {
  return (
    <caption
      data-slot="table-caption"
      className={cn('caption-bottom px-3 pt-3 text-start text-sm text-muted-foreground', className)}
      {...props}
    />
  );
}

export { Table, TableBody, TableCaption, TableCell, TableFooter, TableHead, TableHeader, TableRow };
