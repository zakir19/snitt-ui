'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { PlayIcon } from 'lucide-react';
import { Approval, ApprovalActions, ApprovalDetails } from '@snitt-ui/react/approval';
import { Button, ButtonIcon } from '@snitt-ui/react/button';
import { ContextMeter } from '@snitt-ui/react/context-meter';
import { Conversation, ConversationContent, ConversationScrollButton } from '@snitt-ui/react/conversation';
import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@snitt-ui/react/description-list';
import { applyDecisions, DiffView } from '@snitt-ui/react/diff-view';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import { useMediaQuery } from '@snitt-ui/react/hooks/use-media-query';
import { announce, prepareAnnouncer } from '@snitt-ui/react/lib/announce';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { Plan } from '@snitt-ui/react/plan';
import { Spinner } from '@snitt-ui/react/spinner';
import { StatusIcon } from '@snitt-ui/react/status-icon';
import { Terminal } from '@snitt-ui/react/terminal';
import { TextMorph } from '@snitt-ui/react/text-morph';
import { ToolCall, ToolCallGroup, type ToolPart } from '@snitt-ui/react/tool-call';
import {
  advance,
  after,
  before,
  DONE,
  fresh,
  isWritten,
  isWorking,
  outcome,
  output,
  plan,
  publishing,
  reads,
  review,
  TICK,
  usage,
  type Run,
} from './run.ts';

const money = new Intl.NumberFormat('en', { style: 'currency', currency: 'SEK' });
const task = 'Members should get free shipping. Raise the limit for everyone else from 500 kr to 600 kr.';

const endings = {
  published: { title: 'Published', text: 'New orders get the new shipping rules from now.' },
  held: { title: 'Ready, not published', text: 'The change is saved on a branch. The shop still uses the old rules.' },
  failed: { title: 'Stopped: a test failed', text: 'Only half of the change was accepted, so nothing was published.' },
  unchanged: { title: 'Nothing changed', text: 'Both changes were rejected. The shop keeps its rules.' },
};

/** One step's work: what the agent says, then what it did. */
function Work({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <section className="grid min-w-0 grid-cols-1 gap-2">
      <h2 className="text-sm font-semibold">{title}</h2>
      {note ? <p className="text-sm text-pretty text-muted-foreground">{note}</p> : null}
      {children}
    </section>
  );
}

/** A group while it works. Once stopped, single rows, so nothing cut off gets a tick. */
function Calls({ parts, stopped }: { parts: ToolPart[]; stopped: boolean }) {
  if (!stopped) return <ToolCallGroup parts={parts} />;
  return (
    <div className="sn-cut-y">
      {parts.map((part) => (
        <ToolCall
          key={part.toolCallId}
          part={part.state === 'input-available' ? { ...part, state: 'output-denied' } : part}
          labels={{ denied: 'Stopped' }}
        />
      ))}
    </div>
  );
}

export default function AgentRun() {
  const [started, setStarted] = useState(false);
  const [run, setRun] = useState<Run>(fresh);
  const root = useRef<HTMLElement>(null);
  const list = useListMotion<HTMLDivElement>();
  const wide = useMediaQuery('(min-width: 64rem)');
  const working = started && isWorking(run);
  const finished = run.stage === DONE;
  const { parts, used, cost, seconds } = usage(run, started);
  const ending = finished ? outcome(run) : undefined;

  useEffect(() => {
    if (!working) return;
    const timer = setInterval(() => setRun(advance), TICK);
    return () => clearInterval(timer);
  }, [working]);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    if (ending) announce(endings[ending].title);
  }, [ending]);

  // The start button leaves with its panel, so the log takes the keyboard.
  useLayoutEffect(() => {
    if (started) root.current?.querySelector<HTMLElement>('[data-slot=conversation-viewport]')?.focus({ preventScroll: true });
  }, [started]);

  const test = output(run, 1);
  const again = output(run, 3);
  const taken = review(run);

  return (
    <main ref={root} className="flex h-dvh min-h-128 flex-col overflow-x-clip bg-background text-foreground">
      <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
        <div className="min-w-0 flex-[1_1_14rem]">
          <h1 className="truncate text-lg font-semibold tracking-tight">Free shipping for members</h1>
          <p className="truncate text-sm text-muted-foreground">Asked by Maja Lindqvist</p>
        </div>
        {started ? (
          <div className="ms-auto flex items-center gap-2">
            <p className="text-sm text-muted-foreground tabular-nums">
              <span className="sr-only">Cost so far: </span>
              <NumberTicker value={cost} format={{ style: 'currency', currency: 'SEK' }} />
            </p>
            <ContextMeter used={used} limit={64_000} parts={parts} cost={{ amount: cost, currency: 'SEK' }} />
            <Button
              variant="outline"
              size="sm"
              className="min-w-24"
              onClick={() => {
                if (finished) setRun(fresh);
                else setRun((now) => ({ ...now, stopped: !now.stopped }));
              }}
            >
              <TextMorph>{finished ? 'Run again' : run.stopped ? 'Resume' : 'Stop'}</TextMorph>
            </Button>
          </div>
        ) : null}
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 px-4 pb-4 lg:flex-row lg:gap-4">
        <div className="shrink-0 lg:w-72">
          {/* Remounted when the screen changes size, so it starts folded on a phone without moving. */}
          <Plan key={String(wide)} defaultOpen={wide} title="Plan" steps={plan(run, started)} />
        </div>

        {started ? (
          <Conversation className="-mx-4 min-h-0 lg:-mt-4 flex-[1_1_0]">
            <ConversationContent busy={working} labels={{ log: 'Run log' }}>
              {/* Its own box: each step slides in as the run reaches it. */}
              <div ref={list} className="relative grid grid-cols-1 gap-6">
              <Work key="read" title="Read the shipping rules">
                <Calls parts={reads(run)} stopped={run.stopped && run.stage === 0} />
              </Work>

              {run.stage >= 1 ? (
                <Work key="test" title="Run the tests" note="The rules live in one file. First I check that the tests pass as they are.">
                  <Terminal title="pnpm test shipping" output={test.text} running={test.running} exitCode={test.exitCode} />
                </Work>
              ) : null}

              {run.stage >= 2 ? (
                <Work
                  key="edit"
                  title="Change the rules"
                  note={
                    isWritten(run)
                      ? 'Two changes: the new limit, and the rule for members. Accept or reject each one.'
                      : undefined
                  }
                >
                  {isWritten(run) ? (
                    <DiffView
                      // Once the tests have started on it, it is shown as it was kept.
                      reviewable={run.stage === 2}
                      filename="src/shipping.ts"
                      original={before}
                      modified={run.stage === 2 ? after : applyDecisions(before, after, run.decisions)}
                      context={1}
                      decisions={run.stage === 2 ? run.decisions : {}}
                      onDecisionsChange={(decisions) => setRun((now) => ({ ...now, decisions }))}
                    />
                  ) : (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      {run.stopped ? null : <Spinner label="" />}
                      {run.stopped ? 'Stopped while writing' : 'Writing the change'}
                    </p>
                  )}
                </Work>
              ) : null}

              {run.stage >= 3 && taken !== 'none' ? (
                <Work key="verify" title="Run the tests again">
                  <Terminal title="pnpm test shipping" output={again.text} running={again.running} exitCode={again.exitCode} />
                </Work>
              ) : null}

              {run.stage >= 4 && taken === 'all' ? (
                <Work key="publish" title="Publish to the shop">
                  <Approval
                    title="Publish the new shipping rules"
                    disabled={run.stopped}
                    decision={run.published === null ? null : { approved: run.published }}
                    onDecision={({ approved }) =>
                      setRun((now) => ({ ...now, published: approved, stage: approved ? 4 : DONE, tick: 0 }))
                    }
                  >
                    <ApprovalDetails
                      values={{ Members: 'Always free', Others: 'Free from 600 kr, otherwise 49 kr', When: 'At once, for new orders' }}
                    />
                    <ApprovalActions askReason={false} approveLabel="Publish" />
                  </Approval>
                  {run.published ? <Calls parts={publishing(run)} stopped={run.stopped && !finished} /> : null}
                </Work>
              ) : null}

              {ending ? (
                <section key="summary" className="grid grid-cols-1 gap-3 rounded-xl bg-block p-4">
                  <div className="flex items-start gap-2.5">
                    <StatusIcon status={ending === 'published' ? 'success' : ending === 'failed' ? 'error' : 'warning'} className="mt-0.5" />
                    <div className="min-w-0">
                      <h2 className="font-semibold">{endings[ending].title}</h2>
                      <p className="text-sm text-pretty text-muted-foreground">{endings[ending].text}</p>
                    </div>
                  </div>
                  <DescriptionList className="text-sm">
                    <DescriptionTerm>Changes accepted</DescriptionTerm>
                    <DescriptionDetails>{Object.values(run.decisions).filter((value) => value === 'accepted').length} of 2</DescriptionDetails>
                    <DescriptionTerm>Working time</DescriptionTerm>
                    <DescriptionDetails>{seconds} seconds</DescriptionDetails>
                    <DescriptionTerm>Cost</DescriptionTerm>
                    <DescriptionDetails>{money.format(cost)}</DescriptionDetails>
                  </DescriptionList>
                </section>
              ) : null}
              </div>
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>
        ) : (
          <section aria-labelledby="agent-run-task" className="grid min-h-0 flex-1 content-center justify-items-center gap-5 overflow-y-auto rounded-xl bg-card p-6 text-center text-card-foreground">
            <div className="grid max-w-md gap-2">
              <h2 id="agent-run-task" className="text-xl font-semibold tracking-tight text-balance">
                {task}
              </h2>
              <p className="text-sm text-pretty text-muted-foreground">
                The agent reads the code, changes it and runs the tests. You review the change, and nothing reaches the shop until you say so.
              </p>
            </div>
            <Button size="lg" onClick={() => setStarted(true)}>
              <ButtonIcon>
                <PlayIcon className="rtl:-scale-x-100" />
              </ButtonIcon>
              Start run
            </Button>
          </section>
        )}
      </div>
    </main>
  );
}
