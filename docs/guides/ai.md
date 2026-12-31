---
title: AI interfaces
summary: Which component to use when an assistant answers, asks, acts or gets it wrong.
order: 8.5
---

Most AI components show what a model says. The harder part comes after that: somebody has to steer it, trust it and put it right. These are the components for it, by the moment you need them.

| When | Use |
| --- | --- |
| It answers | [Message](/components/message), [Reasoning](/components/reasoning), [Sources](/components/sources) |
| The answer rests on a guess | [Assumptions](/components/assumptions) |
| The text is almost right | [Tone pad](/components/tone-pad), [Rewrite](/components/rewrite) |
| Two answers are each half right | [Splice](/components/splice) |
| It wants to do one thing | [Approval](/components/approval) |
| It wants to change many things | [Dry run](/components/dry-run) |
| Several agents are waiting for you | [Decision deck](/components/decision-deck) |
| It asks too often, or not enough | [Autonomy](/components/autonomy) |
| It did something you did not want | [Undo trail](/components/undo-trail) |

[Agent desk](/blocks/agent-desk) puts the last three on one screen.

## None of them talks to a model

They take plain data and call you back. That way they work with any model, any library and your own server.

```tsx
<TonePad
  aria-label="Tone"
  {...ends}
  onValueCommit={async (tone) => {
    const text = await rewrite(draft, toneInstruction(tone, ends));
    setVersions((versions) => [...versions, text]);
  }}
/>
<Rewrite versions={versions}>
  <RewriteText marks />
  <RewriteVersions />
</Rewrite>
```

Use `onValueCommit` for anything that costs money. `onValueChange` is called at every stop while the dot is still being dragged.

## Check on the server

What people set in [Autonomy](/components/autonomy) is a wish until your server keeps to it. The rules come without React, so the same code runs where the agent does.

```ts
import { levelOf } from '@snitt-ui/react/autonomy/levels';

const level = levelOf(settings, 'refund');
if (level === 'never') throw new Error('Agents may not refund.');
if (level === 'ask') return askFirst(refund);
```

An action nobody decided on has to ask.

| On a server, import | From |
| --- | --- |
| `levelOf` | `@snitt-ui/react/autonomy/levels` |
| `undoSet`, `redoSet` | `@snitt-ui/react/undo-trail/trail` |
| `toneInstruction` | `@snitt-ui/react/tone-pad/tone` |
| `spliceText` | `@snitt-ui/react/splice/pieces` |

## When it takes a while, or fails

`onUndo`, `onApply` and `onUpdate` may return a promise. The component waits for it, and when it fails it stays as it was, says so and can be tried again. Let the promise fail when your server says no.
