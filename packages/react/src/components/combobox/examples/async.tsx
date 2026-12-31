'use client';

import { useEffect, useState } from 'react';
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxStatus,
} from '@snitt-ui/react/combobox';
import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Spinner } from '@snitt-ui/react/spinner';

const orders = [
  'Order 1043, Maja Lindqvist',
  'Order 1044, Fjällsport AB',
  'Order 1045, Aksel Berg',
  'Order 1046, Kebnekaise Guides',
  'Order 1047, Noor Haddad',
  'Order 1048, Vildmarken Outdoor',
  'Order 1049, Jonas Ek',
];

// Stands in for a request to your server.
function search(query: string): Promise<string[]> {
  const needle = query.trim().toLowerCase();
  return new Promise((resolve) => {
    setTimeout(() => resolve(orders.filter((order) => order.toLowerCase().includes(needle))), 500);
  });
}

export default function ComboboxAsync() {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<{ query: string; orders: string[] }>({ query: '', orders });
  const loading = query !== found.query;

  useEffect(() => {
    let current = true;
    void search(query).then((result) => {
      // A slow answer to old text is thrown away.
      if (current) setFound({ query, orders: result });
    });
    return () => {
      current = false;
    };
  }, [query]);

  const count = found.orders.length;

  return (
    <Field className="max-w-xs">
      <FieldLabel>Order</FieldLabel>
      <Combobox
        items={found.orders}
        filter={null}
        onInputValueChange={(text, details) => {
          if (details.reason !== 'item-press') setQuery(text);
        }}
      >
        <ComboboxInput placeholder="Number or customer" />
        <ComboboxContent>
          <ComboboxStatus>
            {loading ? (
              <>
                <Spinner label="" />
                Searching
              </>
            ) : query && count ? (
              count === 1 ? (
                '1 order found'
              ) : (
                `${count} orders found`
              )
            ) : null}
          </ComboboxStatus>
          <ComboboxEmpty>{loading ? null : 'No order matches.'}</ComboboxEmpty>
          <ComboboxList>
            {(order: string) => (
              <ComboboxItem key={order} value={order}>
                {order}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}
