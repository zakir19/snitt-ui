import type { ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const TEETH = 12;

/** Saw teeth: each one climbs slowly and drops straight, so it can only turn one way. */
const gear = ((): string => {
  const at = (step: number, radius: number): string => {
    const angle = (step / TEETH) * Math.PI * 2;
    return `${(Math.cos(angle) * radius).toFixed(2)} ${(Math.sin(angle) * radius).toFixed(2)}`;
  };
  return `M${Array.from({ length: TEETH }, (_, index) => `${at(index, 31)}L${at(index + 1, 23)}`).join('L')}Z`;
})();

const css = `
.sp-ratchet-upload{--done:0;position:relative;display:block;width:min(100%,312px);height:104px;overflow:clip;border:1px solid transparent;border-radius:16px;background:var(--sp-card);text-align:start;box-shadow:inset 0 0 0 1px var(--sp-line);transition:scale var(--sp-press)}
.sp-ratchet-upload:active{scale:.98}
.sp-ratchet-upload-name,.sp-ratchet-upload-state{position:absolute;inset-inline:92px 14px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.sp-ratchet-upload-name{top:16px;font-size:16px;font-weight:650}
.sp-ratchet-upload-state{top:40px;font-size:14px;color:var(--sp-quiet);font-variant-numeric:tabular-nums}
.sp-ratchet-upload[data-status=failed] .sp-ratchet-upload-state{color:var(--sp-bad-ink);font-weight:600}
.sp-ratchet-upload[data-status=done] .sp-ratchet-upload-state{color:var(--sp-good-ink);font-weight:600}
.sp-ratchet-upload-works{position:absolute;inset-inline-start:8px;top:12px;pointer-events:none;overflow:visible}
[dir=rtl] .sp-ratchet-upload-works{scale:-1 1}
.sp-ratchet-upload-wheel{fill:var(--sp-ink);rotate:var(--turn);transition:rotate var(--sp-pop)}
.sp-ratchet-upload-hub{fill:var(--sp-card)}
.sp-ratchet-upload-track{position:absolute;inset-inline:44px 14px;top:81px;height:3px;clip-path:inset(-30px -2px -10px 0);pointer-events:none}
[dir=rtl] .sp-ratchet-upload-track{clip-path:inset(-30px 0 -10px -2px)}
.sp-ratchet-upload-tape{position:absolute;inset:0;background:repeating-linear-gradient(90deg,var(--sp-edge) 0 3px,transparent 3px 8px)}
.sp-ratchet-upload-car{position:absolute;inset:0;translate:calc(24px + (1 - var(--done))*(100% - 54px)) 0;transition:translate var(--sp-pop)}
.sp-ratchet-upload-car::before{content:'';position:absolute;inset-inline-end:100%;top:0;width:100%;height:3px;background:var(--sp-ink)}
[dir=rtl] .sp-ratchet-upload-car{translate:calc((1 - var(--done))*(54px - 100%) - 24px) 0}
.sp-ratchet-upload-file{position:absolute;inset-inline-start:0;top:-17px;overflow:visible}
.sp-ratchet-upload-pawl{transform-origin:11px 10px;fill:var(--sp-tone);stroke:var(--sp-card);stroke-width:1.5;animation:sp-ratchet-upload-click 190ms ease-out}
.sp-ratchet-upload[data-status=failed] .sp-ratchet-upload-pawl{fill:var(--sp-bad);animation:sp-ratchet-upload-catch 420ms var(--sp-out)}
.sp-ratchet-upload[data-status=failed] .sp-ratchet-upload-wheel{animation:sp-ratchet-upload-slip 420ms var(--sp-out)}
.sp-ratchet-upload[data-status=done] .sp-ratchet-upload-pawl{fill:var(--sp-good);animation:none}
@keyframes sp-ratchet-upload-click{45%{rotate:-16deg}75%{rotate:3deg}}
@keyframes sp-ratchet-upload-catch{0%,20%{rotate:-18deg}55%{rotate:6deg}75%{rotate:-4deg}}
@keyframes sp-ratchet-upload-slip{40%{rotate:calc(var(--turn) - 16deg)}62%{rotate:calc(var(--turn) + 4deg)}}
@media (prefers-reduced-motion:reduce){.sp-ratchet-upload,.sp-ratchet-upload-wheel,.sp-ratchet-upload-car{transition:none}.sp-ratchet-upload-pawl,.sp-ratchet-upload[data-status] :is(.sp-ratchet-upload-pawl,.sp-ratchet-upload-wheel){animation:none}}
@media (forced-colors:active){.sp-ratchet-upload{border-color:ButtonText}.sp-ratchet-upload-wheel,.sp-ratchet-upload-pawl{fill:ButtonText}}
`;

export interface RatchetUploadProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** The name of the file. */
  file: string;
  /** How much has arrived, from 0 to 1. */
  progress?: number;
  /** Where the upload stands. Pressing the button should start, retry or reset it. */
  status?: 'idle' | 'sending' | 'failed' | 'done';
}

/**
 * An upload wound in by a ratchet. The wheel takes the file in tooth by tooth,
 * and when the line drops the pawl holds it, so a retry carries on from there.
 */
export function RatchetUpload({ file, progress = 0, status = 'idle', className, type = 'button', style, ...props }: RatchetUploadProps) {
  const done = Math.min(1, Math.max(0, progress));
  const tooth = Math.floor(done * TEETH * 2 + 1e-6);
  const share = `${Math.round(done * 100)}%`;
  const state = { idle: 'Upload this file', sending: `Sending, ${share}`, failed: `Dropped at ${share}. Retry`, done: 'Sent' }[status];

  return (
    <>
      <Style name="ratchet-upload">{css}</Style>
      <button {...props} type={type} className={classes('sp sp-ratchet-upload', className)} data-status={status} style={{ ...style, ...vars({ '--done': done }) }}>
        <span className="sp-ratchet-upload-name">{file}</span>
        <span className="sp-ratchet-upload-state">{state}</span>
        <span className="sp-ratchet-upload-track" aria-hidden="true">
          <span className="sp-ratchet-upload-tape" />
          <span className="sp-ratchet-upload-car">
            <svg className="sp-ratchet-upload-file" width="22" height="26" viewBox="0 0 22 26">
              <path d="M3 1h11l7 7v17H3Z" fill="var(--sp-tone-soft)" stroke="var(--sp-tone)" strokeWidth="2" strokeLinejoin="round" />
              <path d="M14 1v7h7M7 14h10M7 19h10" fill="none" stroke="var(--sp-tone)" strokeWidth="1.5" />
            </svg>
          </span>
        </span>
        <svg className="sp-ratchet-upload-works" width="76" height="76" viewBox="0 0 76 76" aria-hidden="true">
          <g transform="translate(36 42)">
            <g className="sp-ratchet-upload-wheel" style={vars({ '--turn': `${tooth * (360 / TEETH)}deg` })}>
              <path d={gear} />
              <circle className="sp-ratchet-upload-hub" r="9" />
              <path d="M-2-18h4v10h-4Z" className="sp-ratchet-upload-hub" />
              <circle r="3.500" />
            </g>
          </g>
          {/* A new key for every tooth, so the pawl lifts and falls again. */}
          <g key={tooth}>
            <path className="sp-ratchet-upload-pawl" d="M10 4C20 3 29 7 37 12L36 20.500 30 15C23 13 18 14 12 16A6.200 6.200 0 0 1 10 4Z" strokeLinejoin="round" />
          </g>
          <circle cx="11" cy="10" r="2.500" fill="var(--sp-card)" />
        </svg>
        <span role="status" className="sp-sr">
          {status === 'failed' || status === 'done' ? state : ''}
        </span>
      </button>
    </>
  );
}
