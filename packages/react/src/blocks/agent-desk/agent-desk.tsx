'use client';

import { useState } from 'react';
import { Autonomy, levelOf, type AutonomyValue } from '@snitt-ui/react/autonomy';
import { DecisionDeck, type Verdict } from '@snitt-ui/react/decision-deck';
import { UndoTrail } from '@snitt-ui/react/undo-trail';
import { actions, earlier, questions } from './desk.ts';

const start: AutonomyValue = { alone: ['read'], ask: ['reply', 'refund', 'order', 'price'], never: ['delete'] };

export default function AgentDesk() {
  const [levels, setLevels] = useState(start);
  const [decisions, setDecisions] = useState<Readonly<Record<string, Verdict>>>({});
  /** What was done since you came in, newest first. */
  const [log, setLog] = useState<readonly string[]>([]);
  const [undone, setUndone] = useState<readonly string[]>([]);

  const open = questions.filter((question) => !log.includes(question.id) || decisions[question.id]);
  // Only what still has to be asked is in the deck. What an agent may never do is not asked either.
  const waiting = open.filter((question) => decisions[question.id] || levelOf(levels, question.kind) === 'ask');

  const decide = (id: string, verdict: Verdict | null): void => {
    setLog((now) => (verdict === 'approve' ? [id, ...now] : now.filter((item) => item !== id)));
    setUndone((now) => now.filter((item) => item !== id));
  };

  /** An agent that no longer has to ask does what it was waiting for. */
  const letGo = (value: AutonomyValue): void => {
    const free = questions.filter((question) => levelOf(value, question.kind) === 'alone' && !decisions[question.id] && !log.includes(question.id));
    if (free.length) setLog((now) => [...free.map((question) => question.id), ...now]);
  };

  const entries = [
    ...log.flatMap((id) => {
      const question = questions.find((item) => item.id === id);
      return question ? [{ id, title: question.done, detail: decisions[id] ? `${question.agent}, you approved it` : `${question.agent}, on its own` }] : [];
    }),
    ...earlier,
  ];

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto grid w-full max-w-7xl gap-x-8 gap-y-10 px-4 py-6 lg:grid-cols-2 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)_minmax(0,22rem)] xl:py-10">
        <header className="lg:col-span-full">
          <h1 className="text-2xl font-semibold tracking-tight">Your agents</h1>
          <p className="text-muted-foreground">Support, stock, prices and content at Nordlund &amp; Co</p>
        </header>

        <section aria-labelledby="waiting" className="grid min-w-0 content-start gap-2">
          <h2 id="waiting" className="text-lg font-semibold">
            Waiting for you
          </h2>
          <DecisionDeck
            aria-labelledby="waiting"
            items={waiting.map(({ id, title, agent, why, careful }) => ({ id, title, from: agent, content: <p>{why}</p>, careful }))}
            decisions={decisions}
            onDecisionsChange={setDecisions}
            onDecide={decide}
          />
        </section>

        <section aria-labelledby="done" className="grid min-w-0 content-start gap-3">
          <h2 id="done" className="text-lg font-semibold">
            Done today
          </h2>
          <UndoTrail aria-labelledby="done" entries={entries} undone={undone} onUndoneChange={setUndone} />
        </section>

        <section aria-labelledby="limits" className="grid min-w-0 content-start gap-1 lg:col-span-full xl:col-span-1">
          <h2 id="limits" className="text-lg font-semibold">
            How far they may go
          </h2>
          <Autonomy aria-labelledby="limits" actions={actions} value={levels} onValueChange={setLevels} onValueCommit={letGo} />
        </section>
      </div>
    </main>
  );
}
