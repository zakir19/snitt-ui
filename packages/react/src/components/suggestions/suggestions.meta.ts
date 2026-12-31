import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Suggestions',
  category: 'ai',
  summary: 'Ready made questions that send at once or fill in the message box.',
  aliases: ['PromptSuggestions', 'SuggestionChips', 'Prompts', 'Starters', 'FollowUps'],
  status: 'preview',
  anatomy: `<Suggestions>
  <Suggestion suggestion="Which orders are late?" onSelect={send} />
</Suggestions>`,
  parts: ['Suggestions', 'Suggestion'],
  motion: 'Press a chip and its words drop towards the message box. In a block, the row you press comes loose.',
  examples: [
    { id: 'chips', title: 'Chips that send', description: 'For short follow ups.' },
    { id: 'fill', title: 'Fill in first', description: 'Put the words in a field so they can be changed before sending.' },
    { id: 'list', title: 'As a block', description: 'For longer questions, one to a row.' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves between suggestions.' },
    { keys: ['Enter'], does: 'Chooses the suggestion.' },
    { keys: ['Space'], does: 'Chooses the suggestion.' },
  ],
  accessibility: {
    handled: ['They are buttons in a named group.'],
    yours: ['Move focus to the message box when you fill it in.'],
  },
  usage: { use: ['Starting an empty chat, or offering the likely next question.'], avoid: ['Choosing a filter. Use `ToggleGroup`.'] },
  related: ['prompt-input', 'conversation'],
});
