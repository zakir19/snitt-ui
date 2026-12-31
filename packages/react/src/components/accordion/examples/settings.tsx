import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@snitt-ui/react/accordion';
import { Button } from '@snitt-ui/react/button';
import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';

export default function AccordionSettings() {
  return (
    <Accordion defaultValue={['store']} headingLevel={2} className="max-w-md">
      <AccordionItem value="store">
        <AccordionTrigger>Store details</AccordionTrigger>
        <AccordionContent className="grid justify-items-start gap-3">
          <Field className="w-full">
            <FieldLabel>Store name</FieldLabel>
            <Input defaultValue="Nordlund & Co" />
          </Field>
          <Button size="sm">Save details</Button>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="shipping">
        <AccordionTrigger>Shipping</AccordionTrigger>
        <AccordionContent>
          <Accordion headingLevel={3}>
            <AccordionItem value="sweden">
              <AccordionTrigger>Sweden</AccordionTrigger>
              <AccordionContent>Free on orders over 800 kronor.</AccordionContent>
            </AccordionItem>
            <AccordionItem value="norway">
              <AccordionTrigger>Norway</AccordionTrigger>
              <AccordionContent>99 kronor, customs included.</AccordionContent>
            </AccordionItem>
          </Accordion>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="staff">
        <AccordionTrigger>Staff</AccordionTrigger>
        <AccordionContent>
          <a href="#staff" className="font-medium underline underline-offset-4">
            Manage who can sign in
          </a>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
