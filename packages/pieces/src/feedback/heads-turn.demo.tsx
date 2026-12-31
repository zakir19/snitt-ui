'use client';

import { useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { HeadsTurn } from './heads-turn.tsx';

export const meta: PieceMeta = {
  title: 'Heads turn',
  summary: 'When a goal is reached, every flower along the edge of the dashboard swings round to face the card that did it, nearest first.',
  play: 'click',
  mood: 'loud',
  tags: ['goal', 'success', 'dashboard', 'sunflower', 'celebrate'],
  height: 320,
};

const teams = [
  { name: 'Jackets', sold: 39, goal: 40 },
  { name: 'Boots', sold: 22, goal: 30 },
  { name: 'Fleece', sold: 51, goal: 60 },
];

export default function Demo() {
  const [sold, setSold] = useState(teams.map((team) => team.sold));
  const [reached, setReached] = useState<number>();
  const sell = (i: number): void => {
    const next = sold.map((value, at) => (at === i ? value + 1 : value));
    setSold(next);
    if (next[i] === teams[i]!.goal) setReached(i);
  };
  return (
    <HeadsTurn
      reached={reached}
      cards={teams.map((team, i) => (
        <div key={team.name} style={{ display: 'grid', gap: 4 }}>
          <span style={{ fontSize: 13, color: 'var(--sp-quiet)' }}>{team.name}</span>
          <strong style={{ fontSize: 22, fontVariantNumeric: 'tabular-nums' }}>
            {sold[i]}
            <small style={{ fontSize: 13, fontWeight: 400, color: 'var(--sp-quiet)' }}>/{team.goal}</small>
          </strong>
          <button type="button" onClick={() => sell(i)} aria-label={`Log sale for ${team.name}`} style={{ minHeight: 36, borderRadius: 8, background: 'var(--sp-soft)', fontSize: 13, fontWeight: 600 }}>
            Log sale
          </button>
        </div>
      ))}
    />
  );
}
