import { ContextMeter } from '@snitt-ui/react/context-meter';

export default function ContextMeterBasic() {
  return (
    <ContextMeter
      used={64200}
      limit={200000}
      parts={[
        { label: 'Instructions', tokens: 6100 },
        { label: 'Tools', tokens: 11400 },
        { label: 'Attached files', tokens: 28800 },
        { label: 'Messages', tokens: 17900 },
      ]}
      cost={{ amount: 0.42, currency: 'USD' }}
    />
  );
}
