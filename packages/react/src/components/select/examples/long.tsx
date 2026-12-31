import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@snitt-ui/react/select';

const times = Array.from({ length: 33 }, (_, index) => {
  const minutes = 8 * 60 + index * 15;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
});

export default function SelectLong() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {(['sm', 'default', 'lg'] as const).map((size, index) => (
        <Select key={size} defaultValue={times[index * 8 + 4]}>
          <SelectTrigger size={size} aria-label={`Pickup time, ${size}`} className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {times.map((time) => (
              <SelectItem key={time} value={time}>
                {time}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
    </div>
  );
}
