import { NativeSelect, NativeSelectOptGroup, NativeSelectOption } from '@snitt-ui/react/native-select';

export default function NativeSelectGroups() {
  return (
    <div className="grid max-w-xs gap-3">
      {(['sm', 'default', 'lg'] as const).map((size) => (
        <NativeSelect key={size} size={size} aria-label={`Jacket size, ${size}`} defaultValue="m">
          <NativeSelectOptGroup label="Adults">
            <NativeSelectOption value="s">Small</NativeSelectOption>
            <NativeSelectOption value="m">Medium</NativeSelectOption>
            <NativeSelectOption value="l">Large</NativeSelectOption>
            <NativeSelectOption value="xl" disabled>
              Extra large, sold out
            </NativeSelectOption>
          </NativeSelectOptGroup>
          <NativeSelectOptGroup label="Children">
            <NativeSelectOption value="110">110 to 116 cm</NativeSelectOption>
            <NativeSelectOption value="122">122 to 128 cm</NativeSelectOption>
          </NativeSelectOptGroup>
        </NativeSelect>
      ))}
      <NativeSelect aria-label="Warehouse, locked" disabled defaultValue="gbg">
        <NativeSelectOption value="gbg">Gothenburg warehouse</NativeSelectOption>
      </NativeSelect>
    </div>
  );
}
