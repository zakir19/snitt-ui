import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@snitt-ui/react/accordion';

export default function AccordionMultiple() {
  return (
    <Accordion multiple defaultValue={['jacket', 'boots']} className="max-w-md">
      <AccordionItem value="jacket">
        <AccordionTrigger>Shell jacket, size M</AccordionTrigger>
        <AccordionContent>Picked by Aksel Berg. Ready to pack.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="boots">
        <AccordionTrigger>Winter boots, size 42</AccordionTrigger>
        <AccordionContent>Waiting for the next delivery on Thursday.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="socks">
        <AccordionTrigger>Wool socks, two pairs</AccordionTrigger>
        <AccordionContent>Packed.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="gift" disabled>
        <AccordionTrigger>Gift wrapping is not available</AccordionTrigger>
        <AccordionContent>Gift wrapping is paused.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
