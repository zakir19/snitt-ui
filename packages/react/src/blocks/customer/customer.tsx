'use client';

import { useRef, useState } from 'react';
import { CopyIcon, EllipsisIcon, MailIcon, Trash2Icon } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@snitt-ui/react/alert-dialog';
import { Avatar } from '@snitt-ui/react/avatar';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@snitt-ui/react/breadcrumb';
import { Button, ButtonIcon } from '@snitt-ui/react/button';
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@snitt-ui/react/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@snitt-ui/react/dropdown-menu';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyTitle } from '@snitt-ui/react/empty';
import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { Stat, StatGroup, StatLabel, StatValue } from '@snitt-ui/react/stat';
import { TextMorph } from '@snitt-ui/react/text-morph';
import { Textarea } from '@snitt-ui/react/textarea';
import { toast, Toaster } from '@snitt-ui/react/toast';
import { history, NOW, orders, starting, totalOf, type Entry } from './data.ts';
import { Details, type Contact } from './details.tsx';
import { History } from './history.tsx';
import { money, Orders } from './orders.tsx';

const kept = orders.filter((order) => order.status !== 'returned');
const spent = kept.reduce((sum, order) => sum + totalOf(order), 0);

function Compose({ first, email, onSend }: { first: string; email: string; onSend: (subject: string, message: string) => void }) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button>
            <ButtonIcon>
              <MailIcon aria-hidden="true" />
            </ButtonIcon>
            Write email
          </Button>
        }
      />
      <DialogContent>
        <Form
          className="contents"
          pending={sending}
          onFormSubmit={async (values) => {
            setSending(true);
            await new Promise((resolve) => setTimeout(resolve, 700));
            setSending(false);
            setOpen(false);
            onSend(String(values.subject), String(values.message));
          }}
        >
          <DialogHeader>
            <DialogTitle>Email {first}</DialogTitle>
            <DialogDescription>Goes to {email} from the shop’s address.</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <FieldGroup>
              <Field name="subject">
                <FieldLabel>Subject</FieldLabel>
                <Input required autoComplete="off" />
                <FieldError match="valueMissing">Write a subject.</FieldError>
              </Field>
              <Field name="message">
                <FieldLabel>Message</FieldLabel>
                <Textarea required minRows={4} defaultValue={`Hi ${first},\n\n`} />
                <FieldError match="valueMissing">Write a message.</FieldError>
              </Field>
            </FieldGroup>
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button variant="secondary">Cancel</Button>} />
            <FormSubmit>Send email</FormSubmit>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default function Customer() {
  const [contact, setContact] = useState<Contact>(starting);
  const [tags, setTags] = useState(starting.tags);
  const [entries, setEntries] = useState<Entry[]>(history);
  const [asking, setAsking] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const added = useRef(0);
  const restore = useRef<HTMLButtonElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const first = contact.name.split(' ')[0] ?? contact.name;

  const record = (entry: Pick<Entry, 'kind' | 'title' | 'text'>): void => {
    added.current += 1;
    setEntries((now) => [{ ...entry, id: `new-${added.current}`, at: NOW }, ...now]);
  };

  const copy = (): void => {
    void navigator.clipboard?.writeText(contact.email).catch(() => undefined);
    toast.success('Email address copied', { description: contact.email });
  };

  return (
    <main className="@container min-h-dvh bg-background p-4 sm:p-6">
      <div className="mx-auto grid max-w-6xl gap-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#customers">Customers</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{contact.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {deleted ? (
          <>
            <h1 className="sr-only">{contact.name}</h1>
            <Empty>
              <EmptyArt name="start" />
              <EmptyTitle render={<h2 />}>{contact.name} was deleted</EmptyTitle>
              <EmptyDescription>Her orders stay in the accounts. Restore her within 30 days to get the notes back.</EmptyDescription>
              <EmptyActions>
                <Button
                  ref={restore}
                  variant="secondary"
                  onClick={() => {
                    setDeleted(false);
                    toast.success('Customer restored');
                  }}
                >
                  Restore customer
                </Button>
              </EmptyActions>
            </Empty>
          </>
        ) : (
          <>
            <header className="flex flex-wrap items-center gap-x-4 gap-y-4">
              <Avatar name={contact.name} size="xl" />
              <div className="min-w-0 flex-1 basis-48">
                <h1 className="text-2xl font-semibold tracking-tight wrap-anywhere sm:text-3xl">
                  <TextMorph>{contact.name}</TextMorph>
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">Customer since March 2023. Shops online and in Östersund.</p>
              </div>
              <div className="flex gap-2">
                <Compose
                  first={first}
                  email={contact.email}
                  onSend={(subject, message) => {
                    record({ kind: 'email', title: `You emailed ${first}: ${subject}`, text: message.trim() });
                    toast.success('Email sent', { description: `To ${contact.email}.` });
                  }}
                />
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button ref={more} variant="secondary" size="icon" aria-label="More actions">
                        <EllipsisIcon aria-hidden="true" />
                      </Button>
                    }
                  />
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem onClick={copy}>
                      <CopyIcon />
                      Copy email address
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem variant="destructive" onClick={() => setAsking(true)}>
                      <Trash2Icon />
                      Delete customer
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </header>

            <StatGroup className="*:basis-36">
              <Stat>
                <StatLabel>Spent, after returns</StatLabel>
                <StatValue value={spent} format={money} />
              </Stat>
              <Stat>
                <StatLabel>Orders</StatLabel>
                <StatValue value={orders.length} />
              </Stat>
              <Stat>
                <StatLabel>Average order</StatLabel>
                <StatValue value={Math.round(spent / kept.length)} format={money} />
              </Stat>
              <Stat>
                <StatLabel>Returns</StatLabel>
                <StatValue value={orders.length - kept.length} />
              </Stat>
            </StatGroup>

            <div className="grid items-start gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
              <div className="grid min-w-0 gap-(--cut,2px) overflow-clip rounded-xl">
                <Orders orders={orders} />
                <History entries={entries} onNote={(text) => record({ kind: 'note', title: 'You added a note', text })} />
              </div>
              <div className="grid min-w-0 gap-(--cut,2px) overflow-clip rounded-xl @max-4xl:-order-1">
                <Details contact={contact} onChange={(next) => setContact((now) => ({ ...now, ...next }))} tags={tags} onTags={setTags} />
              </div>
            </div>
          </>
        )}
      </div>

      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent finalFocus={() => restore.current ?? more.current}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {contact.name}?</AlertDialogTitle>
            <AlertDialogDescription>The contact details, notes and tags go away. Her orders stay in the accounts.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep customer</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => setDeleted(true)}>
              Delete customer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Toaster />
    </main>
  );
}
