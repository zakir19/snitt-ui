import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-knife-blade-switch';
const on = `${me}:has(input:checked)`;

// lint-ok: physical - a switchboard is a drawing, the same in both directions
const css = `
${me}{--cu:light-dark(oklch(.66 .12 52),oklch(.72 .11 58));--cu-dark:light-dark(oklch(.48 .1 45),oklch(.54 .09 50));display:inline-grid;justify-items:center;gap:14px;font-weight:600}
${me}-board{position:relative;width:220px;height:250px;border:1.5px solid var(--sp-edge);border-radius:14px;background:radial-gradient(circle 5px at 16px 16px,var(--sp-edge) 90%,transparent),radial-gradient(circle 5px at calc(100% - 16px) 16px,var(--sp-edge) 90%,transparent),radial-gradient(circle 5px at 16px calc(100% - 16px),var(--sp-edge) 90%,transparent),radial-gradient(circle 5px at calc(100% - 16px) calc(100% - 16px),var(--sp-edge) 90%,transparent),var(--sp-card);perspective:520px;perspective-origin:50% 22%;direction:ltr}
${me}-board input{position:absolute;z-index:5;inset:0;width:100%;height:100%;opacity:0}
${me}-board:has(:focus-visible){outline:2px solid var(--sp-ring);outline-offset:3px}
${me}-lamp{position:absolute;left:99px;top:16px;width:22px;height:22px;border:2px solid var(--sp-edge);border-radius:50%;background:var(--sp-soft);transition:background-color 120ms,border-color 120ms,box-shadow 200ms}
${on} ${me}-lamp{background:light-dark(oklch(.83 .16 82),oklch(.88 .15 90));border-color:var(--cu-dark);box-shadow:0 0 0 6px light-dark(oklch(.83 .16 82/.28),oklch(.88 .15 90/.22));transition-delay:300ms}
${me}-post{position:absolute;top:38px;width:30px;height:30px;border-radius:6px;background:var(--cu-dark)}
${me}-post::after{content:'';position:absolute;inset:9px;border-radius:50%;background:var(--cu);box-shadow:inset 0 0 0 2px var(--sp-card)}
${me}-jaw{position:absolute;top:172px;width:9px;height:42px;border-radius:5px 5px 2px 2px;background:var(--cu);box-shadow:inset -3px 0 0 var(--cu-dark)}
${me}-block{position:absolute;top:204px;width:40px;height:22px;border-radius:5px;background:var(--cu-dark)}
${me}-shade,${me}-arm{position:absolute;left:0;top:52px;width:220px;height:154px;transform-origin:50% 0;pointer-events:none;transition:transform var(--sp-move) 70ms,translate var(--sp-move) 70ms}
${me}-shade{translate:14px 14px;transform:scaleY(.44);opacity:.13}
${me}-arm{z-index:2;transform:rotateX(68deg);transform-style:preserve-3d}
${me}-blade{position:absolute;top:0;width:12px;height:100%;border-radius:6px 6px 3px 3px;background:linear-gradient(90deg,var(--cu) 0 55%,var(--cu-dark) 55%)}
/* Bar and grip cast a shadow too, or the blades' shadows look like two loose grey strips. */
${me} ${me}-shade *{background:var(--sp-ink);box-shadow:none;transform:none}
${me}-bar{position:absolute;left:50px;top:108px;width:120px;height:18px;border-radius:9px;background:light-dark(oklch(.3 .015 60),oklch(.8 .02 80))}
${me}-grip{position:absolute;left:88px;top:102px;width:44px;height:30px;border-radius:15px;background:light-dark(oklch(.22 .015 60),oklch(.92 .015 80));box-shadow:inset 0 -5px 0 light-dark(oklch(.14 .01 60),oklch(.72 .02 80));transform:translateZ(16px)}
${on} ${me}-arm,${on} ${me}-shade{transition:transform 430ms linear(0,.05 18%,.27 38%,.62 55%,1 72%,.965 82%,1),translate 310ms ease-in}
${on} ${me}-arm{transform:rotateX(0deg)}
${on} ${me}-shade{translate:4px 5px;transform:scaleY(1)}
/* The jaws end a hundredth of a pixel apart from where they began. The easing multiplies that into the spread and the clamp. */
${me}-jaw{transition:translate 420ms linear(0,-520 16%,-430 30%,90 62%,-30 80%,1)}
${on} ${me}-jaw{transition:translate 500ms linear(0,0 40%,620 60%,520 66%,-90 80%,30 90%,1)}
${on} ${me}-jaw[data-side=a]{translate:-.01px 0}
${on} ${me}-jaw[data-side=b]{translate:.01px 0}
${me}-spark{position:absolute;top:178px;width:0;height:0;opacity:0;pointer-events:none;z-index:3}
${me}-spark i{position:absolute;left:-1.5px;top:-20px;width:3px;height:11px;border-radius:2px;background:light-dark(oklch(.68 .17 65),oklch(.9 .14 92));transform-origin:50% 20px;rotate:var(--r)}
${on} ${me}-spark{animation:sp-knife-blade-switch-spark 260ms 290ms ease-out}
${me}-name{display:flex;gap:10px;align-items:baseline}
${me}-state{min-width:2.4em;color:var(--sp-quiet);font-weight:500}
${me}-state::after{content:attr(data-off)}
${on} ${me}-state::after{content:attr(data-on)}
@keyframes sp-knife-blade-switch-spark{from{opacity:1;scale:.4}60%{opacity:1}to{opacity:0;scale:1.35}}
@media (prefers-reduced-motion:reduce){${me}-arm,${me}-shade,${me}-jaw,${on} ${me}-arm,${on} ${me}-shade,${on} ${me}-jaw{transition:none}${on} ${me}-spark{animation:none}}
@media (forced-colors:active){${me}-blade,${me}-jaw,${me}-grip,${me}-bar,${me}-post{background:CanvasText;forced-color-adjust:none}${on} ${me}-lamp{background:Highlight;forced-color-adjust:none}}
`;

export interface KnifeBladeSwitchProps extends Omit<ComponentProps<'input'>, 'type' | 'role' | 'children'> {
  /** What the switch turns on. It is the name of the control. */
  children: ReactNode;
  /** Word shown when it is closed. */
  onText?: string;
  /** Word shown when it is open. */
  offText?: string;
}

/**
 * A knife switch from an old electrical panel. The copper blades swing down,
 * the sprung jaws spread to let them in and clamp on them, and the lamp lights.
 */
export function KnifeBladeSwitch({ children, onText = 'On', offText = 'Off', className, ...props }: KnifeBladeSwitchProps) {
  return (
    <>
      <Style name="knife-blade-switch">{css}</Style>
      <label className={classes('sp sp-knife-blade-switch', className)}>
        <span className="sp-knife-blade-switch-board">
          <input {...props} type="checkbox" role="switch" />
          <span className="sp-knife-blade-switch-lamp" aria-hidden="true" />
          {[55, 135].map((left) => (
            <span key={left} aria-hidden="true">
              <span className="sp-knife-blade-switch-post" style={{ left }} />
              <span className="sp-knife-blade-switch-block" style={{ left: left - 5 }} />
              <span className="sp-knife-blade-switch-jaw" data-side="a" style={{ left: left }} />
              <span className="sp-knife-blade-switch-jaw" data-side="b" style={{ left: left + 21 }} />
            </span>
          ))}
          <span className="sp-knife-blade-switch-shade" aria-hidden="true">
            <span className="sp-knife-blade-switch-blade" style={{ left: 64 }} />
            <span className="sp-knife-blade-switch-blade" style={{ left: 144 }} />
            <span className="sp-knife-blade-switch-bar" />
            <span className="sp-knife-blade-switch-grip" />
          </span>
          <span className="sp-knife-blade-switch-arm" aria-hidden="true">
            <span className="sp-knife-blade-switch-blade" style={{ left: 64 }} />
            <span className="sp-knife-blade-switch-blade" style={{ left: 144 }} />
            <span className="sp-knife-blade-switch-bar" />
            <span className="sp-knife-blade-switch-grip" />
          </span>
          {[70, 150].map((left) => (
            <span key={left} className="sp-knife-blade-switch-spark" style={{ left }} aria-hidden="true">
              {['-70deg', '-25deg', '25deg', '70deg'].map((turn) => (
                <i key={turn} style={{ rotate: turn }} />
              ))}
            </span>
          ))}
        </span>
        <span className="sp-knife-blade-switch-name">
          {children}
          <span className="sp-knife-blade-switch-state" data-on={onText} data-off={offText} aria-hidden="true" />
        </span>
      </label>
    </>
  );
}
