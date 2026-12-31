'use client';

import { FolderIcon, FolderOpenIcon, FolderPlusIcon, LayoutGridIcon, ListIcon, UploadIcon } from 'lucide-react';
import { Fragment, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@snitt-ui/react/breadcrumb';
import { Button, ButtonIcon } from '@snitt-ui/react/button';
import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@snitt-ui/react/description-list';
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@snitt-ui/react/dialog';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from '@snitt-ui/react/empty';
import { FileUpload, FileUploadDropzone, FileUploadList, FileUploadRejections, FileUploadTrigger, type FileUploadTools } from '@snitt-ui/react/file-upload';
import { useListMotion } from '@snitt-ui/react/hooks/use-list-motion';
import { dateFormat, numberFormat } from '@snitt-ui/react/lib/intl';
import { motion } from '@snitt-ui/react/lib/motion';
import { Lightbox, LightboxContent } from '@snitt-ui/react/lightbox';
import { useLocale } from '@snitt-ui/react/locale-provider';
import { Meter, MeterLabel, MeterValue } from '@snitt-ui/react/meter';
import { SearchField } from '@snitt-ui/react/search-field';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';
import { toast, Toaster } from '@snitt-ui/react/toast';
import { TreeView, type TreeNode } from '@snitt-ui/react/tree-view';
import { ENTRIES, PLAN, ROOT, TODAY, USED, type Entry, type FileKind } from './data.ts';
import { FileEntry, type View } from './entry.tsx';

const KINDS: Record<FileKind, string> = { folder: 'Folder', image: 'Picture', pdf: 'PDF', sheet: 'Spreadsheet', text: 'Text', other: 'File' };
const kindOf = ({ type, name }: File): FileKind =>
  type.startsWith('image/') ? 'image' : /\.pdf$/i.test(name) ? 'pdf' : /\.(xlsx?|csv)$/i.test(name) ? 'sheet' : /\.(txt|md)$/i.test(name) ? 'text' : 'other';

/** Stands in for your own upload. It takes a second or two, by size. */
const send = (file: File, { onProgress, signal }: FileUploadTools): Promise<void> =>
  new Promise((resolve, reject) => {
    let done = 0;
    const step = Math.min(0.2, Math.max(0.05, 400_000 / (file.size || 1)));
    const timer = setInterval(() => {
      done += step;
      onProgress(Math.min(done, 1));
      if (done < 1) return;
      clearInterval(timer);
      resolve();
    }, 120);
    signal.addEventListener('abort', () => {
      clearInterval(timer);
      reject(signal.reason);
    });
  });

export default function Files() {
  const locale = useLocale();
  const [entries, setEntries] = useState<Entry[]>(ENTRIES);
  const [folder, setFolder] = useState('photos');
  const [expanded, setExpanded] = useState([ROOT, 'photos']);
  const [view, setView] = useState<View>('grid');
  const [query, setQuery] = useState('');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [details, setDetails] = useState<Entry | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [uploading, setUploading] = useState<File[]>([]);
  const items = useListMotion<HTMLUListElement>();
  const list = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLSpanElement>(null);
  /** The folder each file was dropped into, which is not always the one in view when it arrives. */
  const destinations = useRef(new Map<File, string>());
  const made = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const running = timers.current;
    return () => running.forEach(clearTimeout);
  }, []);

  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const nameOf = (id: string): string => (id === ROOT ? 'All files' : (byId.get(id)?.name ?? ''));
  const childrenOf = (id: string): Entry[] => entries.filter((entry) => entry.parent === id);
  const pathTo = (id: string): string[] => (id === ROOT ? [ROOT] : [...pathTo(byId.get(id)?.parent ?? ROOT), id]);
  const folders = entries.filter((entry) => entry.kind === 'folder');

  const date = dateFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const unit = (value: number, name: 'kilobyte' | 'megabyte') =>
    numberFormat(locale, { style: 'unit', unit: name, maximumFractionDigits: name === 'megabyte' ? 1 : 0 }).format(value);
  const sizeOf = (entry: Entry): string => {
    if (entry.kind === 'folder') {
      const count = childrenOf(entry.id).length;
      return count === 1 ? '1 item' : `${numberFormat(locale).format(count)} items`;
    }
    return entry.size < 1_000_000 ? unit(Math.max(1, entry.size / 1000), 'kilobyte') : unit(entry.size / 1_000_000, 'megabyte');
  };
  const changedOn = (entry: Entry): string => date.format(new Date(`${entry.changed}T00:00:00Z`));

  const needle = query.trim().toLocaleLowerCase(locale);
  const shown = (needle ? entries.filter((entry) => entry.name.toLocaleLowerCase(locale).includes(needle)) : childrenOf(folder)).toSorted(
    // Folders first, then the newest, so what just arrived is at the top.
    (a, b) => Number(b.kind === 'folder') - Number(a.kind === 'folder') || b.changed.localeCompare(a.changed),
  );
  const used = USED + entries.reduce((sum, entry) => sum + (entry.id.startsWith('new') ? entry.size : 0), 0) / 1e9;

  const openFolder = (id: string) => {
    setQuery('');
    setRenaming(null);
    setFolder(id);
    setExpanded((now) => [...new Set([...now, ...pathTo(id)])]);
  };

  /** Opening a folder from inside itself removes what had focus, so the heading takes it. */
  const enter = (id: string) => {
    flushSync(() => openFolder(id));
    heading.current?.focus();
  };

  const open = (entry: Entry) => {
    if (entry.kind === 'folder') return enter(entry.id);
    setDetails(entry);
    setDetailsOpen(true);
  };

  /** Each picture travels from where it was to where it is in the other layout. */
  const changeView = (next: View) => {
    const thumbs = () => [...(list.current?.querySelectorAll<HTMLElement>('li:not([data-ghost]) [data-thumb]') ?? [])];
    const before = new Map(thumbs().map((thumb) => [thumb, thumb.getBoundingClientRect()]));
    flushSync(() => setView(next));
    for (const thumb of thumbs()) {
      const was = before.get(thumb);
      const now = thumb.getBoundingClientRect();
      if (!was || !now.width) continue;
      motion(thumb, { translate: [`${was.left - now.left}px ${was.top - now.top}px`, '0px 0px'], scale: [`${was.width / now.width}`, '1'] });
      // The words are not worth following: they fade in where they will be read.
      for (const rest of thumb.parentElement?.querySelectorAll(':scope > :not([data-thumb])') ?? []) {
        motion(rest, { opacity: [0, 1] }, { duration: 220 });
      }
    }
  };

  const check = (entry: Entry, name: string): string | undefined => {
    const wanted = name.trim().toLocaleLowerCase(locale);
    if (!wanted) return 'Write a name.';
    if (/[\\/]/.test(wanted)) return 'Leave out the slashes.';
    const taken = childrenOf(entry.parent ?? ROOT).some((other) => other.id !== entry.id && other.name.toLocaleLowerCase(locale) === wanted);
    return taken ? 'That name is taken in this folder.' : undefined;
  };

  const change = (id: string, patch: Partial<Entry>) =>
    setEntries((now) => now.map((entry) => (entry.id === id ? { ...entry, ...patch } : entry)));

  const remove = (entry: Entry) => {
    const gone = new Set([entry.id]);
    for (let before = 0; before !== gone.size; ) {
      before = gone.size;
      for (const other of entries) if (other.parent && gone.has(other.parent)) gone.add(other.id);
    }
    const removed = entries.filter((other) => gone.has(other.id));
    const neighbour = shown[shown.indexOf(entry) + 1] ?? shown[shown.indexOf(entry) - 1];
    flushSync(() => setEntries((now) => now.filter((other) => !gone.has(other.id))));
    // Focus moves to the neighbour, not back to the top of the page.
    const next = neighbour && list.current?.querySelector<HTMLElement>(`li[data-id="${neighbour.id}"] [data-actions]`);
    (next ?? heading.current)?.focus();
    toast(`${entry.name} deleted`, {
      action: { label: 'Undo', onClick: () => setEntries((now) => [...now, ...removed]) },
    });
  };

  const move = (entry: Entry, to: string) => {
    change(entry.id, { parent: to });
    toast.success(`Moved to ${nameOf(to)}`, {
      description: entry.name,
      action: { label: 'Undo', onClick: () => change(entry.id, { parent: entry.parent }) },
    });
  };

  const newFolder = () => {
    const names = new Set(childrenOf(folder).map((entry) => entry.name));
    let name = 'New folder';
    for (let n = 2; names.has(name); n += 1) name = `New folder ${n}`;
    const id = `new-${(made.current += 1)}`;
    flushSync(() => {
      setQuery('');
      setEntries((now) => [...now, { id, parent: folder, kind: 'folder', name, size: 0, changed: TODAY, by: 'You' }]);
    });
    setRenaming(id);
  };

  const take = (files: File[]) => {
    for (const file of files) if (!destinations.current.has(file)) destinations.current.set(file, folder);
    setUploading(files);
  };

  const arrived = (file: File) => {
    // A moment to see the tick, then the row becomes a file among the others.
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      const parent = destinations.current.get(file) ?? ROOT;
      const kind = kindOf(file);
      const id = `new-${(made.current += 1)}`;
      setUploading((now) => now.filter((other) => other !== file));
      setEntries((now) => [
        { id, parent, kind, name: file.name, size: file.size, changed: TODAY, by: 'You', src: kind === 'image' ? URL.createObjectURL(file) : undefined },
        ...now,
      ]);
    }, 900);
    timers.current.add(timer);
  };

  const download = (entry: Entry) => toast('Download started', { description: entry.name });

  const tree = (parent: string): TreeNode[] =>
    childrenOf(parent)
      .filter((entry) => entry.kind === 'folder')
      .map((entry) => {
        const inside = tree(entry.id);
        return { id: entry.id, label: entry.name, icon: <FolderIcon />, expandedIcon: <FolderOpenIcon />, children: inside.length ? inside : undefined };
      });

  return (
    <div className="min-h-dvh bg-background p-2 sm:p-4">
      <FileUpload multiple value={uploading} onValueChange={take} upload={send} onUploaded={arrived} maxSize={25_000_000} className="mx-auto block max-w-6xl">
        <div className="grid gap-1.5 md:min-h-[calc(100dvh-2rem)] md:grid-cols-[16rem_minmax(0,1fr)]">
          <div className="order-last flex flex-col gap-6 rounded-lg rounded-b-3xl bg-card p-4 text-card-foreground md:order-none md:rounded-s-3xl md:rounded-e-lg md:p-5">
            <p className="hidden px-2 text-sm font-semibold md:block">Nordlund & Co</p>
            <nav aria-label="Folders" className="-mt-2 hidden md:block">
              <TreeView
                aria-label="Folders"
                items={[{ id: ROOT, label: 'All files', icon: <FolderIcon />, expandedIcon: <FolderOpenIcon />, children: tree(ROOT) }]}
                selectionMode="single"
                expanded={expanded}
                onExpandedChange={setExpanded}
                value={needle ? [] : [folder]}
                onValueChange={([id]) => id && openFolder(id)}
              />
            </nav>
            <div className="mt-auto grid gap-1.5 px-2">
              <Meter value={used} max={PLAN} format={{ style: 'unit', unit: 'gigabyte', maximumFractionDigits: 1 }}>
                <MeterLabel>Storage</MeterLabel>
                <MeterValue />
              </Meter>
              <p className="text-xs text-muted-foreground">
                of {numberFormat(locale, { style: 'unit', unit: 'gigabyte' }).format(PLAN)} on the team plan
              </p>
            </div>
          </div>

          <main className="min-w-0 rounded-t-3xl rounded-b-lg bg-card text-card-foreground md:rounded-s-lg md:rounded-e-3xl">
            <FileUploadDropzone
              // The whole page area takes a drop. Only the button opens the file chooser.
              onClick={(event) => {
                if (!(event.target as Element).closest('button, a, input')) event.preventDefault();
              }}
              className="flex h-full min-h-[32rem] cursor-auto flex-col items-stretch gap-5 rounded-[inherit] border-transparent bg-transparent p-4 text-start hover:bg-transparent data-dragging:border-dashed data-dragging:bg-transparent data-dragging:text-card-foreground data-dragging:[scale:1] sm:p-6"
            >
              <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                <div className="min-w-0">
                  <h1 className="sr-only">{needle ? 'Search results' : nameOf(folder)}</h1>
                  {/* The trail is the title: where you are is the inked end of it. */}
                  <Breadcrumb className="-ms-1">
                    <BreadcrumbList className="text-base">
                      {(needle ? [ROOT, 'search'] : pathTo(folder)).map((id, index, path) =>
                        index === path.length - 1 ? (
                          <BreadcrumbItem key={id}>
                            <BreadcrumbPage>
                              <span ref={heading} tabIndex={-1} className="sn-focus rounded-full">
                                {id === 'search' ? 'Search results' : nameOf(id)}
                              </span>
                            </BreadcrumbPage>
                          </BreadcrumbItem>
                        ) : (
                          <Fragment key={id}>
                            <BreadcrumbItem>
                              <BreadcrumbLink render={<button type="button" onClick={() => enter(id)} />}>{nameOf(id)}</BreadcrumbLink>
                            </BreadcrumbItem>
                            <BreadcrumbSeparator />
                          </Fragment>
                        ),
                      )}
                    </BreadcrumbList>
                  </Breadcrumb>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={newFolder}>
                    <ButtonIcon>
                      <FolderPlusIcon aria-hidden="true" />
                    </ButtonIcon>
                    New folder
                  </Button>
                  <FileUploadTrigger variant="default" size="default">
                    <ButtonIcon>
                      <UploadIcon />
                    </ButtonIcon>
                    Upload
                  </FileUploadTrigger>
                </div>
              </header>

              <div className="flex items-center gap-2">
                <SearchField
                  aria-label="Search all files"
                  placeholder="Search all files"
                  value={query}
                  onValueChange={setQuery}
                  className="max-w-72 flex-1"
                />
                <SegmentedControl aria-label="Layout" value={view} onValueChange={(next) => changeView(next as View)} className="ms-auto">
                  <SegmentedControlItem value="grid" aria-label="Grid">
                    <LayoutGridIcon aria-hidden="true" className="size-4" />
                  </SegmentedControlItem>
                  <SegmentedControlItem value="list" aria-label="List">
                    <ListIcon aria-hidden="true" className="size-4" />
                  </SegmentedControlItem>
                </SegmentedControl>
              </div>

              <FileUploadRejections />
              <FileUploadList />

              <p role="status" className="sr-only">
                {needle ? `${shown.length} found` : ''}
              </p>

              <Lightbox>
                <div ref={list}>
                  <ul
                    // A new folder is a new list, so it is there at once. Changes within it move.
                    key={needle ? 'search' : folder}
                    ref={items}
                    aria-label={needle ? 'Search results' : `Files in ${nameOf(folder)}`}
                    className={
                      view === 'grid'
                        ? 'relative isolate grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 lg:grid-cols-4'
                        : 'sn-cut-y relative isolate flex flex-col'
                    }
                  >
                    {shown.map((entry) => (
                      <FileEntry
                        key={entry.id}
                        entry={entry}
                        view={view}
                        size={sizeOf(entry)}
                        changed={changedOn(entry)}
                        where={needle ? `In ${nameOf(entry.parent ?? ROOT)}` : undefined}
                        folders={[{ id: ROOT, name: 'All files' }, ...folders]}
                        renaming={renaming === entry.id}
                        onRenaming={(next) => setRenaming((now) => (next ? entry.id : now === entry.id ? null : now))}
                        onRename={(name) => change(entry.id, { name, changed: TODAY })}
                        check={(name) => check(entry, name)}
                        onOpen={() => open(entry)}
                        onDownload={() => download(entry)}
                        onMove={(to) => move(entry, to)}
                        onDelete={() => remove(entry)}
                      />
                    ))}
                  </ul>
                </div>
                <LightboxContent />
              </Lightbox>

              {shown.length ? null : (
                <Empty>
                  <EmptyMedia>
                    <EmptyArt name={needle ? 'search' : 'start'} />
                  </EmptyMedia>
                  <EmptyTitle>{needle ? 'No files match' : 'This folder is empty'}</EmptyTitle>
                  <EmptyDescription>
                    {needle ? `Nothing is called “${query.trim()}”. Try a shorter word.` : 'Drop files here, or press Upload.'}
                  </EmptyDescription>
                  {needle ? (
                    <EmptyActions>
                      <Button variant="secondary" onClick={() => setQuery('')}>
                        Back to the folder
                      </Button>
                    </EmptyActions>
                  ) : null}
                </Empty>
              )}
            </FileUploadDropzone>
          </main>
        </div>
      </FileUpload>

      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{details?.name}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {details ? (
              <DescriptionList>
                <DescriptionTerm>Kind</DescriptionTerm>
                <DescriptionDetails>{KINDS[details.kind]}</DescriptionDetails>
                <DescriptionTerm>Size</DescriptionTerm>
                <DescriptionDetails>{sizeOf(details)}</DescriptionDetails>
                <DescriptionTerm>Changed</DescriptionTerm>
                <DescriptionDetails>
                  {changedOn(details)} by {details.by}
                </DescriptionDetails>
                <DescriptionTerm>Folder</DescriptionTerm>
                <DescriptionDetails>{nameOf(details.parent ?? ROOT)}</DescriptionDetails>
              </DescriptionList>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button variant="secondary">Close</Button>} />
            <DialogClose render={<Button onClick={() => details && download(details)}>Download</Button>} />
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Toaster />
    </div>
  );
}
