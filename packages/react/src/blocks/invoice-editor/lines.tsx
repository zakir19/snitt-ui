'use client';

import { useRef, useState } from 'react';
import { CopyIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { announce, prepareAnnouncer } from '@snitt-ui/react/lib/announce';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Button, ButtonIcon } from '@snitt-ui/react/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@snitt-ui/react/dropdown-menu';
import { Field, FieldError } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';
import { NumberField, NumberFieldGroup, NumberFieldInput } from '@snitt-ui/react/number-field';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@snitt-ui/react/select';
import { Sortable, SortableHandle, SortableItem, SortableMenu } from '@snitt-ui/react/sortable';
import { DropdownMenuSeparator } from '@snitt-ui/react/dropdown-menu';
import { PRODUCTS, RATES, type Line } from './data.ts';

const WHOLE = { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 } as const;

/**
 * Handle, description, quantity, price, VAT, amount, menu. A wide list has one
 * row for each line, a narrower one two, and a phone three.
 */
const columns = [
  'grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_2rem] [grid-template-areas:"grip_name_name_menu"_"._quantity_price_."_"._vat_amount_."]',
  '@[34rem]/lines:grid-cols-[2rem_7.5rem_6.5rem_5rem_minmax(0,1fr)_2rem] @[34rem]/lines:[grid-template-areas:"grip_name_name_name_name_menu"_"._quantity_price_vat_amount_."]',
  '@2xl/lines:grid-cols-[2rem_minmax(0,1fr)_7rem_6.5rem_5rem_6.5rem_2rem] @2xl/lines:[grid-template-areas:"grip_name_quantity_price_vat_amount_menu"]',
].join(' ');

export interface LinesProps {
  lines: Line[];
  onLinesChange: (lines: Line[]) => void;
  /** The invoice is on its way or sent, so nothing can be changed. */
  locked: boolean;
}

export function Lines({ lines, onLinesChange, locked }: LinesProps) {
  /** Lines that come and go are animated here. A reorder already moves by itself. */
  const [moving, setMoving] = useState(true);
  const list = useListMotion<HTMLUListElement>({ enabled: moving });
  const [removed, setRemoved] = useState<{ line: Line; index: number } | null>(null);
  const [fresh, setFresh] = useState('');
  const made = useRef(0);
  const add = useRef<HTMLButtonElement>(null);

  const change = (next: Line[]): void => {
    setMoving(true);
    onLinesChange(next);
  };
  const edit = (id: string, patch: Partial<Line>): void =>
    onLinesChange(lines.map((line) => (line.id === id ? { ...line, ...patch } : line)));

  const append = (line: Omit<Line, 'id' | 'quantity'>): string => {
    made.current += 1;
    const id = `new-${made.current}`;
    change([...lines, { ...line, id, quantity: 1 }]);
    setRemoved(null);
    return id;
  };

  const remove = (id: string): void => {
    const index = lines.findIndex((line) => line.id === id);
    const line = lines[index];
    if (!line) return;
    prepareAnnouncer();
    change(lines.filter((other) => other !== line));
    setRemoved({ line, index });
    announce(`${line.name || 'Empty line'} removed`);
    // The menu that was used is gone, so focus goes to where lines are added.
    requestAnimationFrame(() => add.current?.focus());
  };

  const undo = (): void => {
    if (!removed) return;
    change([...lines.slice(0, removed.index), removed.line, ...lines.slice(removed.index)]);
    setRemoved(null);
    add.current?.focus();
  };

  const duplicate = (line: Line): void => {
    made.current += 1;
    const index = lines.indexOf(line);
    change([...lines.slice(0, index + 1), { ...line, id: `new-${made.current}` }, ...lines.slice(index + 1)]);
  };

  return (
    <div className="@container/lines grid gap-3">
      <div aria-hidden="true" className={`hidden gap-x-2 px-1.5 text-sm text-muted-foreground ${columns} @2xl/lines:grid`}>
        <span className="[grid-area:name] ps-3">Description</span>
        <span className="text-center [grid-area:quantity]">Quantity</span>
        <span className="text-center [grid-area:price]">Price</span>
        <span className="[grid-area:vat] ps-3">VAT</span>
        <span className="text-end [grid-area:amount]">Amount</span>
      </div>

      {/* The box follows the rows, so what is under them rides along when one comes or goes. */}
      <AutoHeight>
        {lines.length ? (
          <Sortable
            ref={list}
            aria-label="Invoice lines"
            onReorder={(order) => {
              setMoving(false);
              onLinesChange(order.map((id) => lines.find((line) => line.id === id)!));
            }}
          >
            {lines.map((line, index) => {
              const name = line.name || `Line ${index + 1}`;
              return (
                <SortableItem
                  key={line.id}
                  value={line.id}
                  label={name}
                  disabled={locked}
                  className={`grid items-start gap-x-2 gap-y-2 p-1.5 ${columns}`}
                >
                  <SortableHandle className="mt-0.5 [grid-area:grip]" />
                  <Field name={`line-${line.id}`} className="[grid-area:name]">
                    <Input
                      aria-label={`Description, line ${index + 1}`}
                      placeholder="What is it for?"
                      value={line.name}
                      onChange={(event) => edit(line.id, { name: event.target.value })}
                      required
                      autoComplete="off"
                      autoFocus={fresh === line.id}
                    />
                    <FieldError match="valueMissing">Say what this line is for.</FieldError>
                  </Field>
                  <NumberField
                    value={line.quantity}
                    onValueChange={(value) => edit(line.id, { quantity: value ?? 0 })}
                    min={0}
                    disabled={locked}
                    className="w-full [grid-area:quantity]"
                    aria-label={`Quantity of ${name}`}
                  />
                  <NumberField
                    value={line.price}
                    onValueChange={(value) => edit(line.id, { price: value ?? 0 })}
                    min={0}
                    disabled={locked}
                    className="w-full [grid-area:price]"
                  >
                    <NumberFieldGroup>
                      <NumberFieldInput aria-label={`Price of ${name} without VAT`} />
                    </NumberFieldGroup>
                  </NumberField>
                  <div className="min-w-0 [grid-area:vat]">
                    <Select items={RATES} value={line.vat} onValueChange={(value) => edit(line.id, { vat: String(value) })}>
                      <SelectTrigger aria-label={`VAT on ${name}`} className="w-full min-w-0">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {RATES.map((rate) => (
                          <SelectItem key={rate.value} value={rate.value}>
                            {rate.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <p className="flex h-9 min-w-0 items-center justify-end font-medium [grid-area:amount]">
                    <NumberTicker value={line.quantity * line.price} format={WHOLE} />
                  </p>
                  <div className="mt-0.5 [grid-area:menu]">
                    <SortableMenu>
                      <DropdownMenuItem onClick={() => duplicate(line)}>
                        <CopyIcon aria-hidden="true" />
                        Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onClick={() => remove(line.id)}>
                        <Trash2Icon aria-hidden="true" />
                        Remove line
                      </DropdownMenuItem>
                    </SortableMenu>
                  </div>
                </SortableItem>
              );
            })}
          </Sortable>
        ) : (
          <p className="rounded-lg bg-block px-4 py-8 text-center text-sm text-muted-foreground">
            No lines yet. Add a product, or an empty line for anything else.
          </p>
        )}
      </AutoHeight>

      <AutoHeight>
        {removed ? (
          <p className="flex flex-wrap items-center justify-between gap-2 pb-3 text-sm">
            <span className="min-w-0 wrap-anywhere">Removed {removed.line.name || 'an empty line'}.</span>
            <Button type="button" variant="outline" size="sm" onClick={undo}>
              Undo
            </Button>
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button ref={add} type="button" variant="secondary">
                  <ButtonIcon>
                    <PlusIcon aria-hidden="true" />
                  </ButtonIcon>
                  Add product
                </Button>
              }
            />
            <DropdownMenuContent className="w-64">
              {PRODUCTS.map((product) => (
                <DropdownMenuItem key={product.name} onClick={() => append(product)}>
                  <span className="min-w-0 flex-1 truncate">{product.name}</span>
                  <span className="text-muted-foreground tabular-nums">{product.price} kr</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button type="button" variant="ghost" onClick={() => setFresh(append({ name: '', price: 0, vat: '25' }))}>
            Add empty line
          </Button>
        </div>
      </AutoHeight>
    </div>
  );
}
