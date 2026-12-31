'use client';

import { DownloadIcon, EllipsisIcon, FolderIcon, FolderInputIcon, FolderOpenIcon, PencilIcon, Trash2Icon } from 'lucide-react';
import { useRef, type KeyboardEvent } from 'react';
import { Button } from '@snitt-ui/react/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@snitt-ui/react/dropdown-menu';
import { Editable, EditableActions, EditableArea, EditableError, EditableInput, EditablePreview } from '@snitt-ui/react/editable';
import { LightboxTrigger } from '@snitt-ui/react/lightbox';
import { cn } from '@snitt-ui/react/lib/utils';
import type { Entry } from './data.ts';

export type View = 'grid' | 'list';

export interface FileEntryProps {
  entry: Entry;
  view: View;
  /** “2.4 MB · 9 Jun” and its two halves, already written for the reader. */
  size: string;
  changed: string;
  /** The folder it is in, shown while searching. */
  where?: string;
  folders: { id: string; name: string }[];
  renaming: boolean;
  onRenaming: (renaming: boolean) => void;
  onRename: (name: string) => void;
  /** Says what is wrong with a new name, or nothing. */
  check: (name: string) => string | undefined;
  onOpen: () => void;
  onDownload: () => void;
  onMove: (folder: string) => void;
  onDelete: () => void;
}

/** Stands in for the first page of a document. */
function Sheet({ name }: { name: string }) {
  const type = name.slice(name.lastIndexOf('.') + 1);
  return (
    <span aria-hidden="true" className="flex aspect-[3/4] h-[78%] flex-col gap-[7%] rounded-sm border border-border bg-card p-[9%]">
      <span className="h-[5%] w-3/4 rounded-full bg-input" />
      <span className="h-[4%] w-full rounded-full bg-border" />
      <span className="h-[4%] w-5/6 rounded-full bg-border" />
      <span className="h-[4%] w-full rounded-full bg-border" />
      <span dir="ltr" className="mt-auto text-start text-[0.625rem] font-medium text-muted-foreground group-data-[view=list]/entry:hidden">.{type}</span>
    </span>
  );
}

export function FileEntry({
  entry,
  view,
  size,
  changed,
  where,
  folders,
  renaming,
  onRenaming,
  onRename,
  check,
  onOpen,
  onDownload,
  onMove,
  onDelete,
}: FileEntryProps) {
  const item = useRef<HTMLLIElement>(null);
  // A menu gives focus back to its button when it closes, which would end a rename at once.
  const keepFocus = useRef(false);
  const list = view === 'list';
  const picture = entry.kind === 'image' && entry.src;
  const press = () => item.current?.querySelector<HTMLElement>('[data-thumb] > button')?.click();

  const startRenaming = () => {
    keepFocus.current = true;
    onRenaming(true);
  };

  const renamed = (next: boolean) => {
    onRenaming(next);
    if (next) return;
    // Enter and Escape leave focus in the field, which is about to be hidden.
    const held = item.current?.contains(document.activeElement);
    if (held) requestAnimationFrame(() => item.current?.querySelector<HTMLElement>('[data-actions]')?.focus());
  };

  const keys = (event: KeyboardEvent) => {
    if (renaming || event.defaultPrevented || event.target instanceof HTMLInputElement) return;
    // Menus are drawn elsewhere, but their keys still bubble through here.
    if (!item.current?.contains(event.target as Node)) return;
    if (event.key === 'F2') {
      event.preventDefault();
      onRenaming(true);
    } else if (event.key === 'Delete') {
      event.preventDefault();
      onDelete();
    }
  };

  const thumb = cn(
    'sn-press sn-focus relative grid aspect-[4/3] w-full place-items-center overflow-hidden border border-transparent',
    list ? 'rounded-sm bg-secondary' : 'rounded-lg bg-block',
  );

  return (
    // F2 and Delete from the picture, the name and the menu button inside, which take focus themselves.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <li
      ref={item}
      data-view={view}
      data-id={entry.id}
      onKeyDown={keys}
      className={cn(
        'group/entry relative min-w-0',
        list
          ? 'grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-x-3 rounded-[3px] bg-block py-2 ps-2 pe-1.5 sm:grid-cols-[3rem_minmax(0,1fr)_5rem_5rem_auto]'
          : 'grid grid-cols-[minmax(0,1fr)_auto] content-start items-start gap-x-1 gap-y-1.5',
      )}
    >
      {/* The picture is the one thing both layouts share, so it is what travels between them. */}
      <div data-thumb="" className={cn('relative z-10 origin-top-left', !list && 'col-span-2')}>
        {picture ? (
          <LightboxTrigger
            src={entry.src as string}
            alt={entry.about ?? entry.name}
            caption={`${entry.name} · ${size}`}
            width={1200}
            height={900}
            aria-label={`Open ${entry.name}`}
            className={thumb}
          >
            <img src={entry.src} alt={entry.about ?? entry.name} draggable={false} className="size-full object-cover" />
          </LightboxTrigger>
        ) : (
          <button type="button" aria-label={`Open ${entry.name}`} onClick={onOpen} className={cn(thumb, 'cursor-pointer')}>
            {entry.kind === 'folder' ? (
              <FolderIcon aria-hidden="true" strokeWidth={1.25} className={cn('fill-current text-muted-foreground', list ? 'size-5' : 'size-1/3')} />
            ) : (
              <Sheet name={entry.name} />
            )}
          </button>
        )}
      </div>

      <div data-about="" className={cn('grid min-w-0', !list && 'col-start-1')}>
        <Editable
          label={`name of ${entry.name}`}
          value={entry.name}
          editing={renaming}
          onEditingChange={renamed}
          onSave={(name) => {
            const wrong = check(name);
            if (wrong) throw new Error(wrong);
          }}
          onValueChange={(name) => onRename(name.trim())}
          className={cn(!list && 'data-editing:grid-cols-[minmax(0,1fr)] data-editing:justify-items-start')}
        >
          <EditableArea>
            <EditablePreview
              // Tiles are narrow, so a long name takes a second line before it is cut.
              className={cn('cursor-pointer py-0.5 text-sm font-medium', !list && 'line-clamp-2 whitespace-normal [overflow-wrap:anywhere]')}
              onClick={(event) => {
                // Here the name opens the file. Renaming is in the menu and on F2.
                event.preventDefault();
                press();
              }}
            />
            <EditableInput required className="py-0.5 text-sm font-medium" />
          </EditableArea>
          <EditableActions />
          <EditableError />
        </Editable>
        <p className={cn('truncate text-xs text-muted-foreground tabular-nums', list && !where && 'sm:hidden')}>
          {where ?? `${size} · ${changed}`}
        </p>
      </div>

      {list ? (
        <>
          <p className="hidden text-sm text-muted-foreground tabular-nums sm:block">{changed}</p>
          <p className="hidden text-end text-sm text-muted-foreground tabular-nums sm:block">{size}</p>
        </>
      ) : null}

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="icon-sm" data-actions="" aria-label={`Actions for ${entry.name}`} className={cn('sn-target text-muted-foreground', renaming && !list && 'invisible')}>
              <EllipsisIcon aria-hidden="true" />
            </Button>
          }
        />
        <DropdownMenuContent
          align="end"
          className="w-48"
          finalFocus={() => {
            const stay = keepFocus.current;
            keepFocus.current = false;
            return !stay;
          }}
        >
          <DropdownMenuItem onClick={press}>
            <FolderOpenIcon />
            Open
          </DropdownMenuItem>
          <DropdownMenuItem shortcut="f2" onClick={startRenaming}>
            <PencilIcon />
            Rename
          </DropdownMenuItem>
          {entry.kind === 'folder' ? null : (
            <>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <FolderInputIcon />
                  Move to
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  {folders.map((folder) => (
                    <DropdownMenuItem key={folder.id} disabled={folder.id === entry.parent} onClick={() => onMove(folder.id)}>
                      {folder.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuItem onClick={onDownload}>
                <DownloadIcon />
                Download
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            <Trash2Icon />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
