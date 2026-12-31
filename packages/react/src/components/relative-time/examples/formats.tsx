import { LocaleProvider } from '@snitt-ui/react/locale-provider';
import { RelativeTime } from '@snitt-ui/react/relative-time';

const now = '2026-06-10T14:00:00Z';
const date = '2026-06-07T14:00:00Z';

export default function Formats() {
  return (
    <ul className="grid gap-2 text-sm">
      <li>
        Long: <RelativeTime date={date} now={now} />
      </li>
      <li>
        Narrow: <RelativeTime date={date} now={now} format="narrow" />
      </li>
      <li lang="sv">
        <LocaleProvider locale="sv-SE">
          Svenska: <RelativeTime date={date} now={now} />
        </LocaleProvider>
      </li>
      <li>
        The date after a week: <RelativeTime date="2026-03-02T10:00:00Z" now={now} dateAfter={7} timeZone="UTC" />
      </li>
    </ul>
  );
}
