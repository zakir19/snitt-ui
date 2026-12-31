import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Autonomy',
  category: 'ai',
  summary: 'One list of what an agent can do, and a cut you move through it: above it acts alone, below it asks first.',
  aliases: ['AutonomyDial', 'AutonomySlider', 'AgentPermissions', 'PermissionLevels', 'Guardrails', 'TrustLevel'],
  status: 'preview',
  anatomy: `<Autonomy
  aria-label="What the agent may do"
  actions={actions}
  defaultValue={{ alone: ['read'], ask: ['send', 'refund'], never: ['delete'] }}
  onValueCommit={save}
/>`,
  parts: ['Autonomy'],
  motion: 'Pull the cut and it opens. Every action it passes slips to the other side of it and changes colour, and when you let go the cut closes on its place.',
  examples: [
    { id: 'basic', title: 'What a shop’s agent may do' },
    { id: 'fixed', title: 'One cut, and rules that stay', description: 'Leave `never` out for a single cut. An action with `fixed` keeps its level, and the cut stops there.' },
  ],
  keyboard: [
    { keys: ['ArrowUp', 'ArrowDown'], does: 'Moves the focused cut past one action.' },
    { keys: ['Home', 'End'], does: 'Moves the cut as far up or down as it goes.' },
    { keys: ['Enter'], does: 'On the button of an action, opens the menu with the levels.' },
  ],
  accessibility: {
    handled: [
      'A cut is a separator that says how many actions are above it.',
      'Every action has a menu, so nothing needs dragging.',
      'What moved and where to is announced. Each level has its own icon and heading, not only a colour.',
    ],
    yours: ['Check the level on your server before the agent acts. `levelOf` from `@snitt-ui/react/autonomy/levels` has no React in it.', 'Name it with `aria-label`.'],
  },
  usage: {
    use: ['Settings for an agent that can do more than answer.'],
    avoid: ['Asking about one action now. Use Approval.'],
  },
  related: ['approval', 'undo-trail', 'switch'],
});
