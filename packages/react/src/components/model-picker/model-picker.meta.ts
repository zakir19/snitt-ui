import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Model picker',
  category: 'ai',
  summary: 'Chooses which model answers and how hard it thinks, from a list your app provides.',
  aliases: ['ModelSelector', 'ModelSelect', 'LLMPicker', 'ReasoningEffort'],
  status: 'preview',
  anatomy: `<ModelPicker models={models} value={model} onValueChange={setModel} />`,
  parts: ['ModelPicker'],
  motion:
    'The list opens out of the button. Raise the effort and the little bars on the button fill one after another while the word rolls up.',
  examples: [
    {
      id: 'basic',
      title: 'Grouped by provider',
      description: 'Search finds names, providers and abilities. Recent choices are listed first.',
    },
    {
      id: 'effort',
      title: 'Effort levels',
      description: 'A model with `efforts={[]}` shows no control.',
    },
    { id: 'form', title: 'In a form' },
  ],
  keyboard: [
    { keys: ['Enter', 'Space', 'ArrowDown'], does: 'Opens the list from the button.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves through the models.' },
    { keys: ['Enter'], does: 'Chooses the highlighted model.' },
    { keys: ['Tab'], does: 'Moves from the search field to the effort levels.' },
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Moves between effort levels.' },
    { keys: ['Escape'], does: 'Closes the list.' },
  ],
  accessibility: {
    handled: [
      'The effort is written out as well as drawn.',
      'Unavailable models stay in the list and are marked as such.',
    ],
    yours: ['Say why a model is unavailable in its `description`.'],
  },
  usage: {
    use: ['People choose the model in a chat or a setting.'],
    avoid: ['A handful of plain options. Use Select.'],
  },
  related: ['combobox', 'prompt-input', 'context-meter'],
});
