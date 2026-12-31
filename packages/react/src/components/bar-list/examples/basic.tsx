import { BarList } from '@snitt-ui/react/bar-list';

export default function Example() {
  return (
    <div className="mx-auto w-full max-w-md">
      <h3 className="mb-2 flex justify-between px-2.5 text-sm font-medium">
        <span>Product</span>
        <span>Sold in June</span>
      </h3>
      <BarList
        data={[
          { name: 'Ull socks', value: 1342 },
          { name: 'Lin wool base layer', value: 1103 },
          { name: 'Vind fleece', value: 818 },
          { name: 'Myr rain trousers', value: 498 },
          { name: 'Fjäll shell jacket', value: 371 },
        ]}
      />
    </div>
  );
}
