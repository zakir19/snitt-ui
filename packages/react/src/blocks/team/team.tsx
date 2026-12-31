'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Tabs, TabsContent, TabsCount, TabsList, TabsTrigger } from '@snitt-ui/react/tabs';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { toast, Toaster } from '@snitt-ui/react/toast';
import { GROUPS, INVITES, MEMBERS, TODAY, YOU, type Invite, type Role } from './data.ts';
import { Groups } from './groups.tsx';
import { InviteDialog } from './invite.tsx';
import { Invites } from './invites.tsx';
import { Members } from './members.tsx';
import { Roles } from './roles.tsx';

/** Stands in for your own requests. */
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function Team() {
  const [tab, setTab] = useState('members');
  const [members, setMembers] = useState(MEMBERS);
  const [invites, setInvites] = useState(INVITES);
  const [groups, setGroups] = useState(GROUPS);
  const [fresh, setFresh] = useState<string[]>([]);
  const [unsaved, setUnsaved] = useState(false);
  const waiting = useRef<Invite[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const invite = async (emails: string[], role: Role) => {
    await wait(700);
    const by = members.find((member) => member.id === YOU)?.name ?? 'You';
    waiting.current = emails.map((email) => ({ email: email.toLowerCase(), role, by, sent: TODAY }));
  };

  /** The list comes into view first, so that the new rows can be seen arriving in it. */
  const arrive = () => {
    const added = waiting.current;
    flushSync(() => setTab('invites'));
    timer.current = setTimeout(() => {
      setFresh(added.map((item) => item.email));
      setInvites((now) => [...added, ...now]);
      toast.success(added.length === 1 ? 'Invite sent' : `${added.length} invites sent`);
    }, 180);
  };

  return (
    <div className="min-h-dvh bg-background px-3 py-6 sm:px-6 sm:py-10">
      <main className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div className="grid gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
            <p className="text-sm text-muted-foreground">Who can get into Nordlund & Co, and what they can do there.</p>
          </div>
          <InviteDialog
            // Only one coloured button at a time: saving a change to the roles comes first.
            variant={unsaved && tab === 'roles' ? 'secondary' : 'default'}
            taken={[...members.map((member) => member.email), ...invites.map((item) => item.email)]}
            onInvite={invite}
            onSent={arrive}
          />
        </header>

        <Tabs value={tab} onValueChange={(next) => setTab(String(next))} className="gap-4">
          <TabsList aria-label="Team" className="max-w-full">
            <TabsTrigger value="members" className="max-sm:px-2.5">
              Members
              <TabsCount className="max-sm:hidden">
                <NumberTicker value={members.length} />
              </TabsCount>
            </TabsTrigger>
            <TabsTrigger value="invites" className="max-sm:px-2.5">
              Invites
              <TabsCount>
                <NumberTicker value={invites.length} />
              </TabsCount>
            </TabsTrigger>
            <TabsTrigger value="groups" className="max-sm:px-2.5">
              Groups
              <TabsCount className="max-sm:hidden">
                <NumberTicker value={groups.length} />
              </TabsCount>
            </TabsTrigger>
            <TabsTrigger value="roles" className="max-sm:px-2.5">
              Roles
            </TabsTrigger>
          </TabsList>

          <TabsContent value="members">
            <Members
              members={members}
              onChange={setMembers}
              onRemove={(id) => setGroups((now) => now.map((group) => ({ ...group, members: group.members.filter((member) => member !== id) })))}
            />
          </TabsContent>
          <TabsContent value="invites">
            <Invites invites={invites} fresh={fresh} onChange={setInvites} />
          </TabsContent>
          <TabsContent value="groups">
            <Groups groups={groups} members={members} onChange={setGroups} />
          </TabsContent>
          {/* Kept, so that changes waiting to be saved survive a look at another tab. */}
          <TabsContent value="roles" keepMounted>
            <Roles members={members} onUnsaved={setUnsaved} />
          </TabsContent>
        </Tabs>
      </main>
      <Toaster />
    </div>
  );
}
