'use client';

import { useRef, useState } from 'react';
import { KeyRoundIcon, MailIcon, MountainIcon } from 'lucide-react';
import { AutoHeight } from '@snitt-ui/react/auto-height';
import { Button } from '@snitt-ui/react/button';
import { Checkbox } from '@snitt-ui/react/checkbox';
import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit, type FormErrors } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { Link } from '@snitt-ui/react/link';
import { PasswordField } from '@snitt-ui/react/password-field';
import { toast, Toaster } from '@snitt-ui/react/toast';

/** Stands in for your own sign-in. It accepts anything with eight characters. */
const signIn = (password: string): Promise<boolean> => new Promise((resolve) => setTimeout(() => resolve(password.length >= 8), 900));

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'email' | 'password'>('email');
  const [errors, setErrors] = useState<FormErrors>({});
  const password = useRef<HTMLInputElement>(null);

  const submit = async (values: Record<string, unknown>): Promise<void> => {
    if (step === 'email') {
      setStep('password');
      return;
    }
    if (await signIn(String(values.password))) {
      setErrors({});
      toast.success('Welcome back', { description: 'Twelve orders are waiting to be packed.' });
      return;
    }
    setErrors({ password: 'That password does not match. Try again, or get a link by email.' });
    password.current?.select();
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-4">
      <div className="grid w-full max-w-md gap-1.5">
        <section aria-labelledby="sign-in-title" className="rounded-t-3xl rounded-b-lg bg-card p-7 text-card-foreground sm:p-9">
          <MountainIcon aria-hidden="true" className="size-7" />
          <h1 id="sign-in-title" className="mt-5 text-2xl font-semibold tracking-tight text-balance">
            Sign in to Nordlund & Co
          </h1>
          <Form errors={errors} onFormSubmit={submit} className="mt-6">
            <AutoHeight>
              <FieldGroup>
                <Field name="email">
                  <div className="flex items-baseline justify-between gap-3">
                    <FieldLabel>Work email</FieldLabel>
                    {step === 'password' ? (
                      <Button
                        type="button"
                        variant="link"
                        size="xs"
                        className="-my-1 px-0"
                        onClick={() => {
                          setStep('email');
                          setErrors({});
                        }}
                      >
                        Change
                      </Button>
                    ) : null}
                  </div>
                  <Input
                    type="email"
                    autoComplete="username webauthn"
                    required
                    readOnly={step === 'password'}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                  <FieldError match="valueMissing">Write the address you use at work.</FieldError>
                  <FieldError match="typeMismatch">Add the part after @, for example nordlund.example.</FieldError>
                </Field>
                {step === 'password' ? (
                  <>
                    <Field name="password" className="[transition:opacity_160ms_ease,translate_var(--spring-move)] motion-reduce:transition-none starting:-translate-y-2 starting:opacity-0">
                      <FieldLabel>Password</FieldLabel>
                      <PasswordField
                        ref={password}
                        autoComplete="current-password"
                        required
                        // The one thing left to do on this screen, right after a press on Continue.
                        autoFocus
                      />
                      <FieldError />
                    </Field>
                    <Field orientation="inline">
                      <Checkbox name="remember" defaultChecked />
                      <FieldLabel>Keep me signed in</FieldLabel>
                    </Field>
                  </>
                ) : null}
              </FieldGroup>
            </AutoHeight>
            {/* Outside the box, so it rides along with the new height and can be pressed all the time. */}
            <FormSubmit size="lg" className="mt-5 w-full">
              {step === 'email' ? 'Continue' : 'Sign in'}
            </FormSubmit>
          </Form>
        </section>
        <div className="grid grid-cols-2 gap-1.5">
          <Button
            variant="ghost"
            size="lg"
            className="rounded-lg rounded-es-3xl bg-card text-sm"
            onClick={() => toast('Looking for a passkey', { description: 'Your browser asks which one to use.' })}
          >
            <KeyRoundIcon aria-hidden="true" />
            Use a passkey
          </Button>
          <Button
            variant="ghost"
            size="lg"
            className="rounded-lg rounded-ee-3xl bg-card text-sm"
            onClick={() => toast.success('Check your inbox', { description: 'The link works for ten minutes.' })}
          >
            <MailIcon aria-hidden="true" />
            Email me a link
          </Button>
        </div>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          New here? <Link href="#invite">Ask Maja for an invite</Link>
        </p>
      </div>
      {/* Two on a page never draw twice, so the block can bring its own. */}
      <Toaster />
    </main>
  );
}
