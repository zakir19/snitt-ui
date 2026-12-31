import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@snitt-ui/react/accordion';

export default function AccordionBasic() {
  return (
    <Accordion defaultValue={['delivery']} className="max-w-md">
      <AccordionItem value="delivery">
        <AccordionTrigger>How long does delivery take?</AccordionTrigger>
        <AccordionContent>Two to four working days in Sweden. Orders placed before noon leave the same day.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="returns">
        <AccordionTrigger>Can I return an item?</AccordionTrigger>
        <AccordionContent>Yes, within 30 days. The return label is in the parcel.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="repairs">
        <AccordionTrigger>Do you repair jackets?</AccordionTrigger>
        <AccordionContent>We patch and reseal shell jackets in our shop in Östersund, whatever their age.</AccordionContent>
      </AccordionItem>
      <AccordionItem value="sizes">
        <AccordionTrigger>Which size should I choose?</AccordionTrigger>
        <AccordionContent>Take your usual size. Shell jackets have room for a fleece underneath.</AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
