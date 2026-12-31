import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Input OTP',
  category: 'forms',
  summary: 'A one-time code from a text message, an email or an authenticator app.',
  aliases: ['OTPInput', 'OTPField', 'PinInput', 'VerificationCode'],
  anatomy: `<InputOTP length={6}>
  <InputOTPGroup>
    <InputOTPSlot index={0} />
    <InputOTPSlot index={1} />
    <InputOTPSlot index={2} />
  </InputOTPGroup>
  <InputOTPSeparator />
  <InputOTPGroup>
    <InputOTPSlot index={3} />
    <InputOTPSlot index={4} />
    <InputOTPSlot index={5} />
  </InputOTPGroup>
</InputOTP>`,
  parts: ['InputOTP', 'InputOTPGroup', 'InputOTPSlot', 'InputOTPSeparator'],
  motion:
    'The cell you are on comes loose, and the ring moves along with you. When the code is complete the cuts close and it becomes one block. A wrong code shakes once.',
  examples: [
    { id: 'basic', title: 'Six digits', description: 'Paste and the code from a text message work as they are.' },
    { id: 'groups', title: 'Two groups' },
    {
      id: 'verify',
      title: 'Checking the code',
      description: 'Check it in `onComplete`. A wrong code shakes once and says how to fix it. The demo code is 482915.',
    },
    { id: 'alphanumeric', title: 'Letters and digits', description: '`validationType` also takes `alpha` and `none`.' },
    { id: 'masked', title: 'Masked', description: 'For a PIN that others should not read over your shoulder.' },
  ],
  keyboard: [
    { keys: ['ArrowLeft', 'ArrowRight'], does: 'Moves between cells.' },
    { keys: ['Home', 'End'], does: 'Goes to the first cell, or the first empty one.' },
    { keys: ['Backspace'], does: 'Removes a character and steps back.' },
    { keys: ['Delete'], does: 'Removes the character in this cell.' },
  ],
  accessibility: {
    handled: [
      'Pasting a whole code and filling it in from a message both work, so nobody has to remember or retype it.',
      'Each cell is named, and only one is in the Tab order.',
      'The cells stay left to right in right to left languages.',
    ],
    yours: ['Give it a label with `Field`.', 'When a code is wrong, say what to do next, in text.'],
  },
  usage: {
    avoid: ['Passwords. Use Password field.', 'Card numbers, postcodes and other numbers people copy. Use Input.'],
  },
  related: ['field', 'password-field', 'input'],
});
