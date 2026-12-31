import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Question flow',
  category: 'ai',
  summary: 'Asks one question at a time, for an agent or a short survey, and keeps the answers as a receipt.',
  aliases: ['Questionnaire', 'Elicitation', 'AskUser', 'Survey', 'Wizard'],
  status: 'preview',
  anatomy: `<QuestionFlow questions={questions} onComplete={send} />`,
  parts: ['QuestionFlow'],
  motion:
    'The next question slides in from the side you are heading to while one more piece of the bar fills. Answer from the keyboard and it is simply there.',
  examples: [
    { id: 'basic', title: 'Three questions', description: 'One choice, several choices and free text.' },
    {
      id: 'resume',
      title: 'Picked up again',
      description: 'Keep `answers` and it opens at the first question without one.',
    },
    {
      id: 'tool',
      title: 'From a tool call',
      description: 'Half written input is fine. The last question cannot be sent while `streaming`.',
    },
    { id: 'receipt', title: 'Receipt', description: 'A saved conversation passes `defaultDone` and the answers.' },
  ],
  keyboard: [
    { keys: ['1 to 9'], does: 'Chooses an option, or takes it back where several can be chosen.' },
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves through the options.' },
    { keys: ['Space'], does: 'Chooses the focused option.' },
    { keys: ['Enter'], does: 'Goes on. In a long text, Shift+Enter starts a new line.' },
    { keys: ['Control+Enter', 'Command+Enter'], does: 'Goes on from anywhere in the question.' },
  ],
  accessibility: {
    handled: [
      'Focus moves into each new question, so nobody is left at the top of the page.',
      'Progress has a text value, and sending is announced.',
      'Nothing is chosen or sent by a key pressed while text is being composed.',
    ],
    yours: ['Write questions that make sense on their own, without the ones before.'],
  },
  usage: {
    use: ['An agent needs a few answers before it can go on.'],
    avoid: ['Fields that belong together. Use a Form.'],
  },
  related: ['choice-card', 'approval', 'form', 'stepper'],
});
