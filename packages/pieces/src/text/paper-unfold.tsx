import type { ComponentProps } from 'react';
import { Split } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-paper-unfold{display:inline-block;perspective:600px;text-wrap:balance}
.sp-paper-unfold-word{position:relative;transform-origin:50% 0;backface-visibility:hidden;animation:sp-paper-unfold-drop var(--sp-loose) calc(var(--i)*70ms) both}
.sp-paper-unfold-word::after{content:'';position:absolute;inset:0;background:linear-gradient(var(--sp-paper),transparent);animation:sp-paper-unfold-light 380ms ease-out calc(var(--i)*70ms) both}
@keyframes sp-paper-unfold-drop{from{rotate:x -96deg}}
@keyframes sp-paper-unfold-light{to{opacity:0}}
@media (prefers-reduced-motion:reduce){
.sp-paper-unfold-word{animation:none}
.sp-paper-unfold-word::after{animation-duration:200ms;animation-delay:0s}
}
`;

export interface PaperUnfoldProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The sentence to unfold. */
  children: string;
}

/** Words that hang folded behind their upper edge and drop open one after another. Runs before any script has loaded. */
export function PaperUnfold({ children, className, ...props }: PaperUnfoldProps) {
  return (
    <>
      <Style name="paper-unfold">{css}</Style>
      <span {...props} className={classes('sp sp-paper-unfold', className)}>
        <Split by="word" className="sp-paper-unfold-word">
          {children}
        </Split>
      </span>
    </>
  );
}
