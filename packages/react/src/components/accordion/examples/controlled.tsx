import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@snitt-ui/react/accordion';
import { Button } from '@snitt-ui/react/button';
import { useState } from 'react';

const all = ['materials', 'care'];

export default function AccordionControlled() {
  const [open, setOpen] = useState<string[]>([]);
  return (
    <div className="grid w-full max-w-md justify-items-start gap-3">
      <Button variant="secondary" size="sm" onClick={() => setOpen(open.length === all.length ? [] : all)}>
        {open.length === all.length ? 'Close all' : 'Open all'}
      </Button>
      <Accordion multiple value={open} onValueChange={(value) => setOpen(value as string[])}>
        <AccordionItem value="materials">
          <AccordionTrigger>Materials</AccordionTrigger>
          <AccordionContent>Recycled nylon face with a membrane free of added PFAS.</AccordionContent>
        </AccordionItem>
        <AccordionItem value="care">
          <AccordionTrigger>Care</AccordionTrigger>
          <AccordionContent>Wash at 30 degrees and tumble dry on low.</AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
