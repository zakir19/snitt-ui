'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RotateCcwIcon, SquarePenIcon } from 'lucide-react';
import { Approval, ApprovalActions, ApprovalDetails, type ApprovalDecision } from '@snitt-ui/react/approval';
import { AttachmentFile, AttachmentGroup } from '@snitt-ui/react/attachment';
import { Button } from '@snitt-ui/react/button';
import { Conversation, ConversationContent, ConversationScrollButton } from '@snitt-ui/react/conversation';
import { CopyButton } from '@snitt-ui/react/copy-button';
import { glideFrom } from '@snitt-ui/react/lib/motion';
import { Markdown } from '@snitt-ui/react/markdown';
import { Message, MessageAction, MessageActions, MessageContent } from '@snitt-ui/react/message';
import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputAttachments,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from '@snitt-ui/react/prompt-input';
import { InlineCitation, Source, Sources, SourcesList, SourcesTrigger } from '@snitt-ui/react/sources';
import { Spinner } from '@snitt-ui/react/spinner';
import { Suggestion, Suggestions } from '@snitt-ui/react/suggestions';
import { ToolCall, ToolCallGroup } from '@snitt-ui/react/tool-call';
import { answer, openers, play, renderers, replyText, TICK, type Progress, type Reply } from './script.ts';

interface Question {
  id: number;
  from: 'user';
  text: string;
  files: File[];
}

interface Answer {
  id: number;
  from: 'assistant';
  reply: Reply;
  tick: number;
  stopped: boolean;
  decision: ApprovalDecision | null;
}

type Entry = Question | Answer;

const progressOf = (entry: Answer): Progress => play(entry.reply, entry.tick, entry.decision?.approved);

const isRunning = (entry: Entry): boolean => {
  if (entry.from === 'user' || entry.stopped) return false;
  const { phase } = progressOf(entry);
  return phase === 'thinking' || phase === 'running';
};

interface ReplyMessageProps {
  entry: Answer;
  onDecision: (decision: ApprovalDecision) => void;
  onRestart: () => void;
  /** The newest answer keeps its buttons on screen. */
  latest: boolean;
}

function ReplyMessage({ entry, latest, onDecision, onRestart }: ReplyMessageProps) {
  const { blocks, phase } = progressOf(entry);
  const running = !entry.stopped && (phase === 'thinking' || phase === 'running');
  const done = phase === 'done';

  return (
    <Message status={running ? 'streaming' : entry.stopped ? 'stopped' : 'complete'} onRetry={onRestart}>
      <MessageContent className="grid grid-cols-1 gap-3">
        {phase === 'thinking' && !entry.stopped ? (
          <p className="flex items-center gap-2 text-muted-foreground">
            <Spinner label="" />
            Thinking
          </p>
        ) : null}
        {blocks.map((block, index) => {
          if (block.kind === 'tools') {
            if (!entry.stopped) return <ToolCallGroup key={index} parts={block.parts} renderers={renderers} />;
            // Row by row once stopped, so nothing that was cut off gets a tick.
            return (
              <div key={index} className="sn-cut-y">
                {block.parts.map((part) => (
                  <ToolCall
                    key={part.toolCallId}
                    part={part.state === 'input-available' ? { ...part, state: 'output-denied' } : part}
                    renderers={renderers}
                    labels={{ denied: 'Stopped' }}
                  />
                ))}
              </div>
            );
          }
          if (block.kind === 'text') {
            return (
              <Markdown key={index} streaming={block.writing && running}>
                {block.text}
              </Markdown>
            );
          }
          if (block.kind === 'cited') {
            return (
              <p key={index}>
                {block.sentences.map((sentence, at) => {
                  const source = sentence.cite ? entry.reply.sources?.[sentence.cite - 1] : undefined;
                  return (
                    <span key={at}>
                      {sentence.text}
                      {source ? <InlineCitation index={sentence.cite!} source={source} /> : null}
                    </span>
                  );
                })}
              </p>
            );
          }
          return (
            <Approval key={index} title={block.ask.title} decision={entry.decision} onDecision={onDecision}>
              <ApprovalDetails values={block.ask.values} />
              <ApprovalActions approveLabel={block.ask.approveLabel} />
            </Approval>
          );
        })}
        {done && entry.reply.sources ? (
          <Sources>
            <SourcesTrigger count={entry.reply.sources.length} />
            <SourcesList>
              {entry.reply.sources.map((source, index) => (
                <Source key={source.sourceId} index={index + 1} source={source} />
              ))}
            </SourcesList>
          </Sources>
        ) : null}
      </MessageContent>
      {done ? (
        <MessageActions visibility={latest ? 'always' : 'hover'}>
          <CopyButton
            value={replyText(blocks)}
            variant="ghost"
            size="icon-sm"
            aria-label="Copy answer"
            className="text-muted-foreground"
          />
          <MessageAction label="Answer again" onClick={onRestart}>
            <RotateCcwIcon aria-hidden="true" />
          </MessageAction>
        </MessageActions>
      ) : null}
    </Message>
  );
}

export default function Chat() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const nextId = useRef(1);
  const root = useRef<HTMLElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  // Where the message box was before the chat opened or closed around it.
  const from = useRef<number>(undefined);
  // Set once a chat has been closed, so only a return fades in and the first paint does not.
  const [returned, setReturned] = useState(false);
  const started = entries.length > 0;
  const running = entries.some(isRunning);
  const last = entries.at(-1);
  const followUps = last?.from === 'assistant' && !last.stopped && progressOf(last).phase === 'done' ? last.reply.next : [];

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setEntries((all) => all.map((entry) => (entry.from === 'assistant' && isRunning(entry) ? { ...entry, tick: entry.tick + 1 } : entry)));
    }, TICK);
    return () => clearInterval(timer);
  }, [running]);

  // The box travels from the middle of the empty screen to the bottom, and back.
  useLayoutEffect(() => {
    if (from.current === undefined || !dock.current) return;
    glideFrom(dock.current, { y: from.current - dock.current.getBoundingClientRect().top }, { spring: 'settle' });
    from.current = undefined;
  }, [started]);

  /** Whatever was pressed is about to go, so the keyboard goes back to the message box. */
  const focusBox = (): void => root.current?.querySelector('textarea')?.focus({ preventScroll: true });

  const rememberBox = (): void => {
    from.current = dock.current?.getBoundingClientRect().top;
  };

  const send = (text: string, files: File[] = []): void => {
    if (running) return;
    if (!started) rememberBox();
    const id = nextId.current;
    nextId.current += 2;
    setEntries((all) => [
      ...all,
      { id, from: 'user', text, files },
      { id: id + 1, from: 'assistant', reply: answer(text, files), tick: 0, stopped: false, decision: null },
    ]);
  };

  const change = (id: number, next: Partial<Answer>): void =>
    setEntries((all) => all.map((entry) => (entry.id === id ? ({ ...entry, ...next } as Entry) : entry)));

  return (
    <main ref={root} className="flex h-dvh min-h-128 flex-col overflow-x-clip bg-background text-foreground">
      <header className="flex min-h-14 items-center gap-3 px-4 py-2">
        <h1 className="min-w-0 flex-1 truncate text-sm font-semibold">
          Shop assistant <span className="font-normal text-muted-foreground">Nordlund & Co</span>
        </h1>
        {started ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              rememberBox();
              setEntries([]);
              setReturned(true);
              focusBox();
            }}
          >
            <SquarePenIcon aria-hidden="true" />
            New chat
          </Button>
        ) : null}
      </header>

      {started ? (
        <Conversation className="flex-1 [transition:opacity_200ms_ease] starting:opacity-0">
          <ConversationContent busy={running} className="gap-6">
            {entries.map((entry) =>
              entry.from === 'user' ? (
                <Message key={entry.id} from="user">
                  {entry.files.length ? (
                    <AttachmentGroup className="justify-end">
                      {entry.files.map((file) => (
                        <AttachmentFile key={file.name} file={file} />
                      ))}
                    </AttachmentGroup>
                  ) : null}
                  {entry.text ? <MessageContent>{entry.text}</MessageContent> : null}
                </Message>
              ) : (
                <ReplyMessage
                  key={entry.id}
                  entry={entry}
                  latest={entry === last}
                  onDecision={(decision) => change(entry.id, { decision })}
                  onRestart={() => change(entry.id, { tick: 0, stopped: false, decision: null })}
                />
              ),
            )}
            {followUps.length ? (
              <Suggestions>
                {followUps.map((text) => (
                  <Suggestion
                    key={text}
                    suggestion={text}
                    onSelect={(question) => {
                      send(question);
                      focusBox();
                    }}
                  />
                ))}
              </Suggestions>
            ) : null}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>
      ) : (
        <div className="flex flex-1 flex-col justify-end gap-2 px-5 pb-6 text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">What do you need, Maja?</h2>
          <p className="text-sm text-pretty text-muted-foreground">Ask about orders, stock or the help pages.</p>
        </div>
      )}

      <div ref={dock} className="relative z-1 mx-auto w-full max-w-[50rem] px-3 sm:px-4">
        <PromptInput
          status={running ? 'streaming' : 'ready'}
          maxFiles={3}
          maxSize={10_000_000}
          onStop={() => setEntries((all) => all.map((entry) => (isRunning(entry) ? ({ ...entry, stopped: true } as Entry) : entry)))}
          onSubmit={({ text, files }) => send(text, files)}
        >
          <PromptInputAttachments />
          <PromptInputTextarea placeholder="Ask the shop assistant" />
          <PromptInputToolbar>
            <PromptInputTools>
              <PromptInputAttachButton />
            </PromptInputTools>
            <PromptInputSubmit />
          </PromptInputToolbar>
        </PromptInput>
      </div>

      {started ? (
        <p className="px-4 pt-2 pb-3 text-center text-xs text-pretty text-muted-foreground">
          It asks you before it sends or orders anything.
        </p>
      ) : (
        // Waits for the message box to pass on its way up.
        <div
          className={`mx-auto w-full max-w-[50rem] flex-[1.4] px-3 pt-3 pb-4 sm:px-4 ${returned ? 'transition-opacity delay-200 duration-200 starting:opacity-0' : ''}`}
        >
          <Suggestions orientation="vertical">
            {openers.map((text) => (
              <Suggestion
                key={text}
                suggestion={text}
                onSelect={(question) => {
                  send(question);
                  focusBox();
                }}
              />
            ))}
          </Suggestions>
        </div>
      )}
    </main>
  );
}
