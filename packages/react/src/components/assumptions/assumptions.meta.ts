import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Assumptions',
  category: 'ai',
  summary: 'Shows what an answer takes for granted. Change one, and only the parts of the answer that hang on it are out of date.',
  aliases: ['AssumptionChips', 'Clarifications', 'Grounding', 'EditableContext', 'AnswerDependencies', 'WhatIf'],
  status: 'preview',
  anatomy: `<Assumptions items={items} defaultValue={values} onUpdate={writeAgain}>
  <AssumptionsList />
  <p>
    The jacket costs <AssumptionText uses="vat">1 295 kr</AssumptionText>.
  </p>
  <AssumptionsUpdate />
</Assumptions>`,
  parts: ['Assumptions', 'AssumptionsList', 'AssumptionText', 'AssumptionsUpdate'],
  motion: 'Point at an assumption and a marker runs over every word that hangs on it. Change it, and those words stay marked until they are written again.',
  examples: [
    { id: 'offer', title: 'An offer' },
    { id: 'forecast', title: 'A part that hangs on two', description: 'Name several ids in `uses`. The part is out of date when any of them changes.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Goes from assumption to assumption, and marks what hangs on each.' },
    { keys: ['Enter'], does: 'Opens the choices.' },
  ],
  accessibility: {
    handled: [
      'A part that is out of date says so to a screen reader and has a line under it, not only a colour.',
      'It is announced once when the answer goes out of date, and again when it is right.',
      'After an update, focus stays where the buttons were.',
    ],
    yours: ['Write options that make sense on their own: “VAT included”, not “Yes”.'],
  },
  usage: {
    use: ['Answers with numbers, dates or prices, where a wrong guess changes the result.'],
    avoid: ['Questions the model has to have answered first. Use Question flow.'],
  },
  related: ['question-flow', 'sources', 'select'],
});
