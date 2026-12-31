import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Plan',
  category: 'ai',
  summary: 'The steps of a task or a checklist, with their state and how far it has come.',
  aliases: ['TodoList', 'TaskList', 'Checklist', 'Steps', 'Queue', 'Task'],
  status: 'preview',
  anatomy: `<Plan title="Restock order" steps={steps} />`,
  parts: ['Plan'],
  motion: 'The step at hand comes loose. When it is done its tick draws, a piece of the bar fills and the next one comes loose.',
  examples: [
    { id: 'agent', title: 'An agent at work' },
    { id: 'checklist', title: 'Getting started', description: 'The same component works as an onboarding checklist. Give steps an `action`.' },
    { id: 'nested', title: 'Nested steps and problems' },
  ],
  keyboard: [
    { keys: ['Enter'], does: 'Shows or hides the steps.' },
    { keys: ['Space'], does: 'Same as Enter.' },
  ],
  accessibility: {
    handled: [
      'Every step says its state in words, and each state has its own shape.',
      'The step in progress is marked as the current step and announced when it changes.',
    ],
  },
  usage: {
    use: ['A plan an agent follows, or a short setup checklist.'],
    avoid: ['Pages of a form one after another. Use Stepper.'],
  },
  related: ['stepper', 'tool-call', 'progress'],
});
