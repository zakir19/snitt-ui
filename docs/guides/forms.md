---
title: Forms
summary: Labels, errors and sending, with or without a form library.
order: 8
---

## A field

`Field` ties a label, a control, a hint and an error together. Screen readers get the right names, and an invalid control says why.

```tsx
<Field name="email" validationMode="onBlur">
  <FieldLabel>Work email</FieldLabel>
  <Input type="email" required autoComplete="email" />
  <FieldError match="valueMissing">Write the address you sign in with.</FieldError>
  <FieldError match="typeMismatch">Add the part after @, for example nordlund.example.</FieldError>
</Field>
```

The rules are the browser’s own: `required`, `type`, `min`, `pattern`. For your own rule, pass `validate` and return a sentence when something is wrong.

## Every control works in a form

Give it a `name` and its value is in the form data, also for the ones that are not native inputs: select, switch, slider, date picker, tags.

| Control | Value sent |
| --- | --- |
| Date picker | `2026-06-10` |
| Date range | Two entries, named with `startName` and `endName` |
| Several choices | One entry per choice |

## Errors from the server

```tsx
<Form errors={{ email: 'This address already has an account. Sign in instead.' }}>
```

They appear at the field with that name, and go away when the person changes it. See [Form](/components/form).

## When to check

Our default is to wait. Nothing turns red while someone is still typing for the first time. A field is checked when they leave it or send the form, and from then on while they type, so an error disappears the moment it is fixed.

Keep the send button enabled. A disabled button cannot say what is missing.

## With a form library

Controls use `value` and `onValueChange`, so they fit any library. The [Form](/components/form) page has a recipe for React Hook Form, and shows how to use a schema from Zod or Valibot without an adapter.
