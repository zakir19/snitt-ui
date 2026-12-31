import { describe, expect, it } from 'vitest';
import { complete, crossCut, levelOf, moveTo, type AutonomyValue } from './levels.ts';

const value: AutonomyValue = { alone: ['read', 'draft'], ask: ['send', 'refund'], never: ['delete'] };
const free = (): boolean => false;

describe('levelOf', () => {
  it('lets nothing act alone that nobody decided on', () => {
    expect(levelOf(value, 'read')).toBe('alone');
    expect(levelOf(value, 'delete')).toBe('never');
    expect(levelOf(value, 'something new')).toBe('ask');
  });
});

describe('complete', () => {
  it('drops what is gone, asks about what is new and counts nothing twice', () => {
    expect(complete({ alone: ['read', 'old'], ask: ['read'], never: [] }, ['read', 'new'])).toEqual({ alone: ['read'], ask: ['new'], never: [] });
  });

  it('keeps a single cut single', () => {
    expect(complete({ alone: [], ask: [] }, ['read'])).toEqual({ alone: [], ask: ['read'] });
  });
});

describe('crossCut', () => {
  it('passes one action, in either direction', () => {
    expect(crossCut(value, 'alone', true, free)).toEqual({ alone: ['read', 'draft', 'send'], ask: ['refund'], never: ['delete'] });
    expect(crossCut(value, 'alone', false, free)).toEqual({ alone: ['read'], ask: ['draft', 'send', 'refund'], never: ['delete'] });
    expect(crossCut(value, 'ask', true, free).never).toEqual([]);
  });

  it('stops at the end and at an action that is fixed', () => {
    expect(crossCut({ alone: [], ask: ['send'] }, 'alone', false, free)).toEqual({ alone: [], ask: ['send'] });
    expect(crossCut(value, 'alone', true, (id) => id === 'send')).toBe(value);
  });
});

describe('moveTo', () => {
  it('arrives on the side it came from', () => {
    expect(moveTo(value, 'refund', 'alone').alone).toEqual(['read', 'draft', 'refund']);
    expect(moveTo(value, 'read', 'ask').ask).toEqual(['read', 'send', 'refund']);
    expect(moveTo(value, 'read', 'alone')).toBe(value);
  });
});
