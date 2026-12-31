import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Password field',
  category: 'forms',
  summary: 'A password input with a show button, a Caps Lock note and an optional strength meter.',
  aliases: ['PasswordInput', 'PasswordToggleField'],
  status: 'preview',
  anatomy: `<Field>
  <FieldLabel>Password</FieldLabel>
  <PasswordField autoComplete="new-password" />
  <PasswordStrength score={score} />
</Field>`,
  parts: ['PasswordField', 'PasswordStrength'],
  motion:
    'Show the password and it wipes in over the dots. The strength bar fills piece by piece.',
  examples: [
    { id: 'basic', title: 'Sign in', description: 'The default `autoComplete` is `current-password`.' },
    {
      id: 'strength',
      title: 'New password with strength',
      description: 'Set `autoComplete="new-password"`, so password managers offer to make one. Your app works out the score.',
    },
    { id: 'states', title: 'Sizes and states' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves from the input to the show button.' },
    { keys: ['Space', 'Enter'], does: 'On the button, shows or hides the password.' },
  ],
  accessibility: {
    handled: [
      'The button keeps one name and says whether it is pressed.',
      'Pressing the button with a mouse or finger leaves the cursor in the input.',
      'The password is hidden again when the form is sent.',
      'The strength is a word as well as a colour, and is read out only when typing pauses.',
    ],
    yours: [
      'Give it a visible label.',
      'Set `autoComplete` to `current-password` or `new-password`.',
      'Never block pasting, and do not limit the length to something short.',
    ],
  },
  usage: {
    avoid: ['One-time codes from a text message or an app. Use Input OTP.'],
  },
  related: ['field', 'input', 'input-otp'],
});
