import { ArrowRightIcon, FileTextIcon } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@snitt-ui/react/button';
import { dateFormat, numberFormat } from '@snitt-ui/react/lib/intl';
import { LocaleProvider } from '@snitt-ui/react/locale-provider';
import { Progress, ProgressLabel, ProgressValue } from '@snitt-ui/react/progress';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { Head } from './head.tsx';

const LINES: { code: string; from?: 'yours' | 'ours' }[] = [
  { code: '<ButtonPrimitive' },
  { code: '  data-slot="button"' },
  { code: '  className={cn(styles, "rounded-full")}', from: 'yours' },
  { code: '  focusableWhenDisabled={loading}', from: 'ours' },
  { code: '  {...props}' },
  { code: '/>' },
];

function Merge() {
  return (
    <div className="hm-merge">
      <p className="hm-file">
        <FileTextIcon aria-hidden="true" />
        components/ui/button.tsx
      </p>
      <ol>
        {LINES.map(({ code, from }, index) => (
          <li key={code} data-from={from}>
            <span aria-hidden="true">{index + 41}</span>
            <code>{code}</code>
            {from ? <em>{from === 'yours' ? 'Yours' : 'New'}</em> : null}
          </li>
        ))}
      </ol>
      <p className="hm-merge-note">An example. Version 0.2.0 isn’t out yet.</p>
    </div>
  );
}

const WORDS = {
  'en-GB': { name: 'English', order: 'Your order', arrives: 'Arrives', total: 'Total', packed: 'Packing', pay: 'Pay' },
  'sv-SE': { name: 'Svenska', order: 'Din beställning', arrives: 'Kommer', total: 'Totalt', packed: 'Packas', pay: 'Betala' },
  ar: { name: 'العربية', order: 'طلبك', arrives: 'يصل', total: 'المجموع', packed: 'التعبئة', pay: 'ادفع' },
  'ja-JP': { name: '日本語', order: 'ご注文', arrives: 'お届け日', total: '合計', packed: '梱包', pay: '支払う' },
} as const;
type Language = keyof typeof WORDS;

function Languages() {
  const [language, setLanguage] = useState<Language>('ar');
  const words = WORDS[language];
  const day = new Date('2026-06-16T00:00:00Z');
  return (
    <div className="grid gap-4">
      <SegmentedControl aria-label="Language" size="sm" value={language} onValueChange={(value) => setLanguage(value as Language)} className="justify-self-start">
        {Object.entries(WORDS).map(([key, { name }]) => (
          <SegmentedControlItem key={key} value={key}>
            <span lang={key}>{name}</span>
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <LocaleProvider locale={language}>
        <div lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'} className="hm-order">
          <p className="font-semibold">{words.order}</p>
          <dl>
            <div>
              <dt>{words.arrives}</dt>
              <dd>{dateFormat(language, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(day)}</dd>
            </div>
            <div>
              <dt>{words.total}</dt>
              <dd>{numberFormat(language, { style: 'currency', currency: 'EUR' }).format(1249.5)}</dd>
            </div>
          </dl>
          <Progress value={62}>
            <ProgressLabel>{words.packed}</ProgressLabel>
            <ProgressValue />
          </Progress>
          <Button className="justify-self-end">
            {words.pay}
            <ArrowRightIcon aria-hidden="true" className="rtl:-scale-x-100" />
          </Button>
        </div>
      </LocaleProvider>
    </div>
  );
}

/** What happens after the first day. */
export function Own() {
  return (
    <section className="hm-section" data-tone="light" aria-labelledby="own">
      <div className="hm-wide">
        <Head id="own" title="Take the code, keep the updates">
          Copied code is yours to change, and usually that is where the updates end. Ours has a way back: <code>npx @snitt-ui/cli upgrade</code> brings the next version
          into the files you made your own.
        </Head>
        <div className="hm-pair">
          <div>
            <article className="hm-card hm-card-sky">
              <Merge />
              <div>
                <h3>
                  <Link to="/docs/updating">Your changes survive</Link>
                </h3>
                <p>It takes the version you copied, what you did to it and what we did to it, and joins the three. Where both changed the same line, it asks.</p>
              </div>
            </article>
            <article className="hm-card hm-card-black">
              <div className="hm-files" aria-hidden="true">
                <p className="hm-file">
                  <FileTextIcon />
                  AGENTS.md
                </p>
                <p className="hm-file-line">Before you use a component, read its page.</p>
                <i className="hm-stream" />
                <p className="hm-file hm-file-whole">
                  <FileTextIcon />
                  @snitt-ui/react/docs/components/dialog.md
                </p>
              </div>
              <div>
                <h3>
                  <Link to="/docs/agents">Your agent reads the real props</Link>
                </h3>
                <p>The documentation comes inside the package, so it is always about the version you have. It is also there as llms.txt and as a shadcn registry.</p>
              </div>
            </article>
          </div>
          <div>
            <article className="hm-card hm-card-black hm-card-tall">
              <div>
                <h3>
                  <Link to="/docs/languages">Any language, either direction</Link>
                </h3>
                <p>Dates, amounts and plurals follow the reader. Arabic turns the whole layout around, arrows too.</p>
              </div>
              <div className="dark">
                <Languages />
              </div>
            </article>
            <article className="hm-card hm-card-sky">
              <div>
                <h3>
                  <Link to="/docs/theming">Names you already know</Link>
                </h3>
                <p>Where shadcn/ui has the same component, the parts and the colour names are the same. The theme you have works as it is.</p>
              </div>
              <pre className="hm-snippet">
                <code>{"import {\n  Dialog, DialogTrigger,\n  DialogContent, DialogTitle,\n} from '@snitt-ui/react/dialog';"}</code>
              </pre>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
