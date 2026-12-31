import { Calendar } from '@snitt-ui/react/calendar';
import { LocaleProvider } from '@snitt-ui/react/locale-provider';

export default function CalendarLocale() {
  return (
    <div className="flex flex-wrap items-start gap-4">
      <LocaleProvider locale="sv-SE">
        <Calendar aria-label="Leveransdag" weekNumbers defaultValue="2026-06-10" />
      </LocaleProvider>
      <LocaleProvider locale="th-TH">
        <Calendar aria-label="วันจัดส่ง" defaultValue="2026-06-10" />
      </LocaleProvider>
    </div>
  );
}
