'use client';

import { createContext, use } from 'react';

export interface ConversationState {
  /** Whether the reader is at the newest message. */
  atEnd: boolean;
  /** Messages that arrived while they were reading further up. */
  unread: number;
}

export interface ConversationStore {
  subscribe: (listener: () => void) => () => void;
  get: () => ConversationState;
  set: (next: ConversationState) => void;
  /** Set by the content while it is mounted. */
  scrollToEnd: (behavior?: ScrollBehavior) => void;
  focus: () => void;
  /** True once the first messages are on screen. History never animates. */
  live: boolean;
}

const AT_END: ConversationState = { atEnd: true, unread: 0 };

export function createStore(): ConversationStore {
  let state = AT_END;
  const listeners = new Set<() => void>();
  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get: () => state,
    set: (next) => {
      if (next.atEnd === state.atEnd && next.unread === state.unread) return;
      state = next;
      listeners.forEach((listener) => listener());
    },
    scrollToEnd: () => {},
    focus: () => {},
    live: false,
  };
}

export const ConversationContext = createContext<ConversationStore | undefined>(undefined);

/** The conversation around this element, or nothing outside one. */
export function useConversationStore(): ConversationStore | undefined {
  return use(ConversationContext);
}
