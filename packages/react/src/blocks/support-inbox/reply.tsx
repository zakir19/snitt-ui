'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';
import { Button } from '@snitt-ui/react/button';
import { Kbd } from '@snitt-ui/react/kbd';
import { WorkingText } from '@snitt-ui/react/working-text';
import { Textarea } from '@snitt-ui/react/textarea';
import type { Draft } from './data.ts';

export interface ReplyState {
  /** `suggested` shows the draft as it is, `writing` waits for one. */
  mode: 'suggested' | 'own' | 'writing';
  text: string;
  draft?: Draft;
}

interface ReplyProps {
  name: string;
  order: string;
  state: ReplyState;
  /** The words on screen, so a sent reply can leave from where they are. */
  words: RefObject<HTMLElement | null>;
  onChange: (next: ReplyState) => void;
  onAskDraft: () => void;
  onSend: (text: string) => void;
}

/**
 * One box for the answer. A draft sits in it as plain words; editing draws a
 * field around the same words, so nothing moves that you did not move.
 */
export function Reply({ name, order, state, words, onChange, onAskDraft, onSend }: ReplyProps) {
  const { mode, text, draft } = state;
  const field = useRef<HTMLTextAreaElement>(null);
  const send = useRef<HTMLButtonElement>(null);
  const focus = useRef<'field' | 'send' | null>(null);

  useLayoutEffect(() => {
    const wanted = focus.current;
    if (!wanted || mode === 'writing') return;
    focus.current = null;
    if (wanted === 'send') send.current?.focus();
    const area = field.current;
    if (wanted === 'field' && area) {
      area.focus({ preventScroll: true });
      area.setSelectionRange(area.value.length, area.value.length);
    }
  });

  const go = (next: Partial<ReplyState>, then: 'field' | 'send' | null): void => {
    focus.current = then;
    onChange({ ...state, ...next });
  };

  const submit = (value: string): void => {
    if (!value.trim()) return;
    focus.current = 'field';
    onSend(value.trim());
  };

  return (
    <section aria-label={`Reply to ${name}`} className="grid gap-2 rounded-2xl bg-muted p-2">
      {mode === 'writing' ? (
        <p role="status" className="px-3 py-2 text-sm font-medium">
          <WorkingText>Reading order {order}</WorkingText>
        </p>
      ) : mode === 'suggested' && draft ? (
        <>
          <p className="flex flex-wrap items-baseline justify-between gap-x-3 px-3 pt-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Suggested reply</span>
            <span>From: {draft.basis}</span>
          </p>
          {/* The same padding, border and type as the field, so editing does not shift a letter. */}
          <p
            ref={(node) => {
              words.current = node;
            }}
            dir="auto"
            className="max-h-48 overflow-y-auto rounded-lg border border-transparent px-3 py-[7px] text-sm whitespace-pre-wrap pointer-coarse:text-base"
          >
            {draft.text}
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button ref={send} onClick={() => submit(draft.text)}>
              Send reply
            </Button>
            <Button variant="ghost" onClick={() => go({ mode: 'own', text: draft.text }, 'field')}>
              Edit
            </Button>
            <Button variant="ghost" className="ms-auto text-muted-foreground" onClick={() => go({ mode: 'own', text: '' }, 'field')}>
              Write my own
            </Button>
          </div>
        </>
      ) : (
        <>
          <Textarea
            ref={(node) => {
              field.current = node;
              words.current = node;
            }}
            aria-label={`Your reply to ${name}`}
            placeholder={`Write to ${name.split(' ')[0]}`}
            minRows={2}
            maxRows={8}
            dir="auto"
            value={text}
            onValueChange={(value) => onChange({ ...state, text: value })}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) return;
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                submit(text);
              }
            }}
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <Button disabled={!text.trim()} onClick={() => submit(text)}>
              Send reply
            </Button>
            <span className="text-muted-foreground max-sm:hidden pointer-coarse:hidden">
              <Kbd keys="mod+enter" />
            </span>
            {draft ? (
              <Button variant="ghost" className="ms-auto" onClick={() => go({ mode: 'suggested' }, 'send')}>
                Back to the draft
              </Button>
            ) : (
              <Button
                variant="ghost"
                className="ms-auto"
                onClick={() => {
                  focus.current = 'send';
                  onAskDraft();
                }}
              >
                Draft a reply
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
