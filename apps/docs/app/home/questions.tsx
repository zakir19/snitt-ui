import { ArrowUpRightIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@snitt-ui/react/accordion';

const QUESTIONS: { ask: string; answer: ReactNode }[] = [
  { ask: 'What does it cost?', answer: 'Nothing. All of it is MIT, and there is no paid tier. Use it at work, change it, sell what you build with it.' },
  {
    ask: 'Do I need Tailwind?',
    answer: (
      <>
        No. With Tailwind CSS 4 you add one line to your stylesheet. Without it you import one that is ready made.{' '}
        <Link to="/docs/installation">Installation</Link> has both.
      </>
    ),
  },
  {
    ask: 'We use shadcn/ui. Can we mix them?',
    answer: (
      <>
        Yes. The colour names are the same, so our components take on your theme. You can add them one at a time with the shadcn command, once you have{' '}
        <Link to="/docs/installation#as-copied-code">added our registry</Link>.
      </>
    ),
  },
  {
    ask: 'What does it add to my page?',
    answer: 'Every component has its own import, so you ship what you use. Its page says what it weighs. A few of the large ones, such as charts and the data grid, need a package you install yourself.',
  },
  { ask: 'Does it work with server rendering?', answer: 'Yes. Components that need no state render on the server, and every example is tested for a difference between the two.' },
  { ask: 'Can I change how things move?', answer: 'Yes. There are five springs, and each is a CSS variable. Replace one and everything that uses it follows.' },
  { ask: 'Is it ready for production?', answer: 'It is young: this is version 0.1. Until version 1.0 a new minor version can break something, and the changelog then says how to change your code. The table above says what has not been tested.' },
];

export function Questions() {
  return (
    <section className="hm-section hm-questions dark" data-tone="dark" aria-labelledby="questions">
      <div className="hm-wide">
        <div>
          <h2 id="questions">Before you start</h2>
          <p>
            Something else?{' '}
            <Link to="/docs/introduction" prefetch="intent">
              Read the guides
              <ArrowUpRightIcon aria-hidden="true" className="ms-1 inline size-4" />
            </Link>
          </p>
        </div>
        <Accordion defaultValue={['0']}>
          {QUESTIONS.map(({ ask, answer }, index) => (
            <AccordionItem key={ask} value={String(index)}>
              <AccordionTrigger>{ask}</AccordionTrigger>
              <AccordionContent>{answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
