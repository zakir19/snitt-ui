'use client';

import { useState, type ReactNode } from 'react';
import { MountainIcon } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@snitt-ui/react/accordion';
import { Button, LinkButton } from '@snitt-ui/react/button';
import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@snitt-ui/react/description-list';
import { Link } from '@snitt-ui/react/link';
import { Navbar, NavbarActions, NavbarBrand, NavbarContent, NavbarItem, NavbarMenu, NavbarMenuToggle } from '@snitt-ui/react/navbar';
import { Stepper, StepperContent, StepperDescription, StepperItem, StepperList, StepperTitle, StepperTrigger } from '@snitt-ui/react/stepper';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@snitt-ui/react/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@snitt-ui/react/tabs';
import { GARMENTS, RepairEstimate } from './repair-estimate.tsx';

const SECTIONS = [
  { id: 'how', name: 'How it works' },
  { id: 'prices', name: 'Prices' },
  { id: 'questions', name: 'Questions' },
];

const STEPS = [
  {
    title: 'You drop it off',
    when: 'Day 1',
    body: 'Bring it to Storgatan 14 or post it to us. Every piece gets a paper tag with your name and a number.',
  },
  {
    title: 'We look and price it',
    when: 'Day 2',
    body: 'We check the whole garment, not only the hole you found. You get the price by email and nothing is cut until you say yes.',
  },
  {
    title: 'We mend it',
    when: 'Days 3 to 5',
    body: 'Patches are matched as closely as our fabric shelf allows. Zips are sewn in with the same stitch as the factory used.',
  },
  {
    title: 'Wash and water test',
    when: 'Day 6',
    body: 'Shells are washed, reproofed and held under the tap. If water gets through a seam, it goes back to the bench.',
  },
  {
    title: 'It comes back to you',
    when: 'Day 7',
    body: 'Collect it in the shop or have it posted. The repair is guaranteed for a year.',
  },
];

const QUESTIONS = [
  {
    id: 'brands',
    question: 'Do you only repair what you sell?',
    answer: 'No. We mend outdoor clothes and packs from any maker, whatever their age.',
  },
  {
    id: 'price',
    question: 'What if the price turns out higher?',
    answer: 'We ask you first. If you say no, we send it back as it came and you pay only the postage.',
  },
  {
    id: 'dirty',
    question: 'Should I wash it before I send it?',
    answer: 'Yes, if you can. Mud and grease stop glue from holding. If you cannot, we wash it for the price in the list.',
  },
  {
    id: 'visible',
    question: 'Will the repair be visible?',
    answer: 'Usually, a little. A patch in a close colour is stronger than one that tries to hide. Tell us if you want it bright.',
  },
  {
    id: 'guarantee',
    question: 'How long is the repair guaranteed?',
    answer: 'One year from the day you get it back. Bring it in and we do it again at no cost.',
  },
];

/** The heading sits in a column of its own beside its content, on a wide screen. */
function Section({ id, title, intro, children }: { id: string; title: string; intro: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="grid scroll-mt-20 gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16">
      <div className="grid content-start gap-3">
        <h2 id={`${id}-title`} className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          {title}
        </h2>
        <p className="max-w-sm text-pretty text-muted-foreground">{intro}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default function Landing() {
  const [step, setStep] = useState(1);
  const links = SECTIONS.map((section) => (
    <NavbarItem key={section.id} href={`#${section.id}`}>
      {section.name}
    </NavbarItem>
  ));

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Navbar className="mx-auto max-w-6xl sm:px-3">
        <NavbarBrand href="#top">
          <MountainIcon aria-hidden="true" />
          <span className="truncate">Nordlund & Co</span>
        </NavbarBrand>
        <NavbarContent>{links}</NavbarContent>
        <NavbarActions>
          <LinkButton href="#top" variant="secondary" size="sm" className="max-[26rem]:hidden">
            Get a price
          </LinkButton>
          <NavbarMenuToggle />
        </NavbarActions>
        <NavbarMenu>{links}</NavbarMenu>
      </Navbar>

      <main id="top" className="mx-auto grid max-w-6xl gap-24 px-4 pt-6 pb-24 sm:px-8 sm:pt-10 lg:gap-32">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16">
          <div className="grid gap-6 lg:sticky lg:top-24 lg:pt-8">
            <h1 className="max-w-[9ch] text-5xl leading-none font-semibold tracking-tighter text-balance sm:text-6xl lg:text-7xl">
              Torn is not worn out
            </h1>
            <p className="max-w-md text-lg text-pretty text-muted-foreground">
              Our workshop in Östersund patches shells, replaces zips and washes down. Tick what is wrong and see what it
              costs before you send anything.
            </p>
            <ul className="grid gap-1.5 text-sm font-medium">
              <li>You approve the price before we start</li>
              <li>Any maker, any age</li>
              <li>Every repair guaranteed for a year</li>
            </ul>
          </div>
          <RepairEstimate />
        </div>

        <Section id="how" title="Seven days on the bench" intro="What happens between the day you hand it over and the day you wear it again.">
          <Stepper value={step} onValueChange={setStep} orientation="vertical" linear={false}>
            <StepperList aria-label="How a repair goes">
              {STEPS.map((item, index) => (
                <StepperItem key={item.title}>
                  <StepperTrigger>
                    <StepperTitle>{item.title}</StepperTitle>
                    <StepperDescription>{item.when}</StepperDescription>
                  </StepperTrigger>
                  <StepperContent>
                    <p className="max-w-md text-pretty">{item.body}</p>
                    <Button variant="secondary" size="sm" className="mt-3" onClick={() => setStep(index === STEPS.length - 1 ? 1 : index + 2)}>
                      {index === STEPS.length - 1 ? 'Back to the first step' : 'Next step'}
                    </Button>
                  </StepperContent>
                </StepperItem>
              ))}
            </StepperList>
          </Stepper>
        </Section>

        <Section id="prices" title="Prices" intro="Work and materials included. Postage is 79 kr each way.">
          <Tabs defaultValue="jacket">
            <TabsList aria-label="Price list">
              {GARMENTS.map((garment) => (
                <TabsTrigger key={garment.id} value={garment.id} className="max-sm:px-2.5">
                  {garment.name}
                </TabsTrigger>
              ))}
            </TabsList>
            {GARMENTS.map((garment) => (
              <TabsContent key={garment.id} value={garment.id} className="pt-3">
                <Table aria-label={`Prices, ${garment.name.toLowerCase()}`}>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Repair</TableHead>
                      <TableHead numeric>Days</TableHead>
                      <TableHead numeric>Price</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {garment.jobs.map((job) => (
                      <TableRow key={job.id}>
                        <TableCell className="font-medium">{job.name}</TableCell>
                        <TableCell numeric>{job.days}</TableCell>
                        <TableCell numeric>{job.price} kr</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TabsContent>
            ))}
          </Tabs>
        </Section>

        <Section id="questions" title="Before you send it" intro="What people ask at the counter.">
          <Accordion headingLevel={3} defaultValue={['brands']}>
            {QUESTIONS.map((item) => (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionTrigger>{item.question}</AccordionTrigger>
                <AccordionContent>{item.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Section>
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-4 sm:px-8 sm:pb-8">
        <div className="grid gap-0.5 md:grid-cols-3">
          <div className="grid content-start gap-2 rounded-t-3xl rounded-b-cut bg-card p-6 text-sm text-card-foreground md:rounded-s-3xl md:rounded-e-cut">
            <h2 className="text-base font-semibold">The workshop</h2>
            <address className="not-italic">
              Storgatan 14
              <br />
              831 30 Östersund
            </address>
          </div>
          <div className="grid content-start gap-2 rounded-cut bg-card p-6 text-sm text-card-foreground">
            <h2 className="text-base font-semibold">Open</h2>
            <DescriptionList>
              <DescriptionTerm>Monday to Friday</DescriptionTerm>
              <DescriptionDetails>10 to 18</DescriptionDetails>
              <DescriptionTerm>Saturday</DescriptionTerm>
              <DescriptionDetails>10 to 14</DescriptionDetails>
            </DescriptionList>
          </div>
          <div className="grid content-start justify-items-start gap-2 rounded-t-cut rounded-b-3xl bg-card p-6 text-sm text-card-foreground md:rounded-s-cut md:rounded-e-3xl">
            <h2 className="text-base font-semibold">Ask us</h2>
            <p>Send a photo of the damage and we answer within two working days.</p>
            <Link href="mailto:repairs@nordlund.example" variant="standalone">
              repairs@nordlund.example
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
