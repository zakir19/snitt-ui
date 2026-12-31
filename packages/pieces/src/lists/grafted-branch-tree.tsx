'use client';

import { useEffect, useRef, useState, type ComponentProps, type PointerEvent } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const ROW = 40;

const css = `
.sp-grafted-branch-tree{position:relative;width:min(100%,340px);height:calc(var(--rows)*${ROW}px)}
.sp-grafted-branch-tree-row{position:absolute;inset-inline:0;top:0;height:${ROW}px;translate:0 calc(var(--at)*${ROW}px);transition:translate 520ms cubic-bezier(.65,0,.25,1)}
.sp-grafted-branch-tree .sp-grafted-branch-tree-item{position:absolute;inset-block:4px;inset-inline-end:0;display:flex;align-items:center;gap:9px;padding:0 12px;border-radius:9px;text-align:start;font-size:14px;touch-action:none;user-select:none;transition:background-color 140ms,box-shadow 160ms,scale var(--sp-press),translate var(--sp-move)}
.sp-grafted-branch-tree .sp-grafted-branch-tree-folder{inset-inline-start:0;font-weight:700}
.sp-grafted-branch-tree .sp-grafted-branch-tree-file{inset-inline-start:46px;background:var(--sp-card);cursor:grab}
.sp-grafted-branch-tree-folder[data-target]{background:var(--sp-tone-soft);box-shadow:inset 0 0 0 2px var(--sp-tone)}
.sp-grafted-branch-tree-file[data-held]{z-index:2;scale:1.03;box-shadow:0 12px 20px -10px color-mix(in oklab,#000 55%,transparent),inset 0 0 0 2px var(--sp-tone)}
.sp-grafted-branch-tree-file[data-dragged]{cursor:grabbing;transition:scale var(--sp-press)}
.sp-grafted-branch-tree-row:has([data-held],[data-bound]){z-index:2}
.sp-grafted-branch-tree-item svg{flex:none;width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linejoin:round}
.sp-grafted-branch-tree-trunk{position:absolute;inset-inline-start:18px;top:${ROW - 6}px;width:3px;border-radius:2px;background:var(--sp-ink);height:calc(var(--files)*${ROW}px - ${ROW / 2 - 8}px);transition:height 520ms cubic-bezier(.65,0,.25,1)}
.sp-grafted-branch-tree-trunk[data-empty]{height:0}
/* The twig ends in a slant once it is cut, and grows back onto the trunk when it is grafted. */
.sp-grafted-branch-tree-twig{position:absolute;inset-inline-start:19px;top:${ROW / 2 - 2}px;width:27px;height:5px;background:var(--sp-ink);clip-path:polygon(0 0,100% 0,100% 100%,0 100%);transition:clip-path 110ms var(--sp-out)}
.sp-grafted-branch-tree-twig[data-cut]{clip-path:polygon(16px 0,100% 0,100% 100%,9px 100%)}
[dir=rtl] .sp-grafted-branch-tree-twig{scale:-1 1}
.sp-grafted-branch-tree-wrap{position:absolute;inset-inline-start:17px;top:${ROW / 2 - 10}px;width:28px;height:20px;overflow:visible;fill:none;stroke:var(--sp-tone);stroke-width:4;stroke-linecap:round;pointer-events:none;z-index:1}
[dir=rtl] .sp-grafted-branch-tree-wrap{scale:-1 1}
.sp-grafted-branch-tree-wrap path{stroke-dasharray:1;stroke-dashoffset:1;animation:sp-grafted-branch-tree-bind 150ms ease-out forwards,sp-grafted-branch-tree-fall 420ms cubic-bezier(.5,0,1,.6) forwards;animation-delay:calc(var(--i)*90ms + 80ms),calc(1100ms + var(--i)*70ms)}
@keyframes sp-grafted-branch-tree-bind{to{stroke-dashoffset:0}}
@keyframes sp-grafted-branch-tree-fall{to{translate:0 18px;rotate:25deg;opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-grafted-branch-tree *{transition:none!important}.sp-grafted-branch-tree-wrap{display:none}}
@media (forced-colors:active){.sp-grafted-branch-tree-trunk,.sp-grafted-branch-tree-twig{background:CanvasText}.sp-grafted-branch-tree-item{border:1px solid ButtonText}}
`;

export interface Folder {
  name: string;
  files: readonly string[];
}

export interface GraftedBranchTreeProps extends Omit<ComponentProps<'div'>, 'children' | 'onChange'> {
  /** The tree to begin with. */
  folders: readonly Folder[];
  /** Called after a file has changed folder. */
  onChange?: (folders: Folder[]) => void;
  /** Read out while a file is being carried. `{file}` and `{folder}` are filled in. */
  carrying?: string;
}

/**
 * A file tree where a move is a graft: the file is cut off at a slant, carried
 * over and bound onto its new folder, and the binding then falls away. Drag a
 * file, or press it and then press a folder.
 */
export function GraftedBranchTree({ folders, onChange, carrying = 'Carrying {file}. Choose a folder, now {folder}.', className, style, ...props }: GraftedBranchTreeProps) {
  const [tree, setTree] = useState(() => folders.map((folder) => ({ name: folder.name, files: [...folder.files] })));
  const [held, setHeld] = useState<string>();
  const [target, setTarget] = useState(0);
  const [cut, setCut] = useState<string>();
  const [bound, setBound] = useState({ file: '', times: 0 });
  const drag = useRef({ x: 0, y: 0, moved: false, over: -1 });
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (time: number, run: () => void) => timers.current.push(setTimeout(run, time));
  const home = (file: string) => tree.findIndex((folder) => folder.files.includes(file));

  // A dropped file is already cut and in the hand: it goes on from where it was let go.
  const graft = (file: string, to: number, dropped = false) => {
    setHeld(undefined);
    if (to < 0 || to === home(file)) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setCut(file);
    later(calm || dropped ? 0 : 110, () => {
      const next = tree.map((folder, index) => ({ name: folder.name, files: index === to ? [file, ...folder.files] : folder.files.filter((other) => other !== file) }));
      setTree(next);
      onChange?.(next);
    });
    later(calm ? 0 : dropped ? 520 : 630, () => {
      setCut(undefined);
      setBound(({ times }) => ({ file, times: times + 1 }));
    });
    later(2500, () => setBound((now) => (now.file === file ? { ...now, file: '' } : now)));
  };

  const folderAt = (y: number) => {
    const rows = root.current!.querySelectorAll('[data-folder]');
    let found = -1;
    // A folder owns everything from its own row down to the next one.
    rows.forEach((row, index) => {
      if (y >= row.getBoundingClientRect().top) found = index;
    });
    return found;
  };
  const down = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, moved: false, over: -1 };
  };
  const move = (file: string) => (event: PointerEvent<HTMLButtonElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const x = event.clientX - drag.current.x;
    const y = event.clientY - drag.current.y;
    if (!drag.current.moved && Math.hypot(x, y) < 5) return;
    drag.current.moved = true;
    drag.current.over = folderAt(event.clientY);
    // The piece may be shown scaled: the file must not run ahead of the finger.
    const scale = event.currentTarget.getBoundingClientRect().height / (event.currentTarget.offsetHeight || 1) || 1;
    event.currentTarget.style.translate = `${x / scale}px ${y / scale}px`;
    event.currentTarget.dataset.dragged = '';
    setHeld(file);
    setTarget(drag.current.over);
  };
  const up = (file: string) => (event: PointerEvent<HTMLButtonElement>) => {
    if (!drag.current.moved) return;
    event.currentTarget.style.translate = '';
    delete event.currentTarget.dataset.dragged;
    graft(file, drag.current.over, true);
  };

  let at = 0;
  const rows = tree.flatMap((folder, index) => [{ folder, index, at: at++, file: '' }, ...folder.files.map((file) => ({ folder, index, at: at++, file }))]);
  // Keyed by name and drawn in a fixed order, so a moved row travels and does not jump.
  rows.sort((a, b) => (a.file || a.folder.name).localeCompare(b.file || b.folder.name, 'en'));

  return (
    <>
      <Style name="grafted-branch-tree">{css}</Style>
      <div
        {...props}
        ref={root}
        className={classes('sp sp-grafted-branch-tree', className)}
        style={{ ...vars({ '--rows': at }), ...style }}
        onKeyDown={(event) => {
          if (!held) return;
          if (event.key === 'Escape') setHeld(undefined);
          const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
          if (step === undefined) return;
          event.preventDefault();
          const next = (target + step + tree.length) % tree.length;
          setTarget(next);
          root.current?.querySelectorAll<HTMLElement>('[data-folder]').forEach((row) => row.dataset.folder === tree[next]!.name && row.focus());
        }}
      >
        {rows.map(({ folder, index, at: place, file }) =>
          file ? (
            <div key={file} className="sp-grafted-branch-tree-row" style={vars({ '--at': place })}>
              <span className="sp-grafted-branch-tree-twig" data-cut={cut === file || held === file || undefined} aria-hidden="true" />
              {bound.file === file && (
                <svg key={bound.times} className="sp-grafted-branch-tree-wrap" viewBox="0 0 28 20" data-bound aria-hidden="true">
                  {[0, 1, 2, 3].map((turn) => (
                    <path key={turn} pathLength="1" style={vars({ '--i': turn })} d={`M${3 + turn * 6} 18L${9 + turn * 6} 2`} />
                  ))}
                </svg>
              )}
              <button
                type="button"
                className="sp-grafted-branch-tree-item sp-grafted-branch-tree-file"
                data-held={held === file || cut === file || undefined}
                data-grab={`0,${ROW * 4}`}
                aria-pressed={held === file}
                onClick={() => {
                  // A drag ends in a click as well, which is not meant.
                  if (drag.current.moved) return void (drag.current.moved = false);
                  setTarget(home(file));
                  setHeld(held === file ? undefined : file);
                }}
                onPointerDown={down}
                onPointerMove={move(file)}
                onPointerUp={up(file)}
              >
                <svg viewBox="0 0 17 17" aria-hidden="true">
                  <path d="M4 1.500h6l3.500 3.500v10.500H4ZM10 1.500V5h3.500" />
                </svg>
                {file}
              </button>
            </div>
          ) : (
            <div key={folder.name} className="sp-grafted-branch-tree-row" style={vars({ '--at': place, '--files': folder.files.length })}>
              <span className="sp-grafted-branch-tree-trunk" data-empty={!folder.files.length || undefined} aria-hidden="true" />
              <button type="button" className="sp-grafted-branch-tree-item sp-grafted-branch-tree-folder" data-folder={folder.name} data-target={(held !== undefined && target === index) || undefined} onClick={() => held && graft(held, index)}>
                <svg viewBox="0 0 17 17" aria-hidden="true">
                  <path d="M1.500 3.500h5l1.500 2h7.500v8h-14Z" />
                </svg>
                {folder.name}
              </button>
            </div>
          ),
        )}
        <span className="sp-sr" role="status">
          {held ? carrying.replace('{file}', held).replace('{folder}', tree[target]?.name ?? '') : ''}
        </span>
      </div>
    </>
  );
}
