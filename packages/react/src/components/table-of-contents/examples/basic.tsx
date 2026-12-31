import { TableOfContents } from '@snitt-ui/react/table-of-contents';

const sections = [
  { id: 'returns-window', title: 'How long you have', text: 'You can return anything within 60 days of delivery.' },
  { id: 'returns-condition', title: 'What condition', text: 'Try it on indoors. Keep the tags on until you are sure.' },
  { id: 'returns-send', title: 'How to send it', text: 'Use the label in your parcel and leave it at any pick up point.' },
  { id: 'returns-money', title: 'Your money', text: 'We pay you back the same way you paid, within five working days.' },
  { id: 'returns-exchange', title: 'Exchanges', text: 'Want another size? Say so on the return slip and we send it first.' },
  { id: 'returns-repairs', title: 'Repairs', text: 'A torn seam is mended for free in the shop, for as long as you own it.' },
];

export default function TableOfContentsBasic() {
  return (
    <div className="grid gap-4 sm:grid-cols-[11rem_1fr]">
      <TableOfContents headings={sections} />
      <article aria-label="Returns" tabIndex={0} className="h-72 overflow-y-auto rounded-xl bg-card px-5 text-sm leading-6 text-card-foreground">
        {sections.map((section) => (
          <section key={section.id} className="pt-4 pb-8">
            <h3 id={section.id} className="text-base font-semibold">
              {section.title}
            </h3>
            <p className="pt-2">{section.text}</p>
            <p className="pt-2 text-muted-foreground">Questions go to help@nordlund.example.</p>
          </section>
        ))}
      </article>
    </div>
  );
}
