/**
 * How a piece brings its own CSS. React puts the style in the head once,
 * however many copies are on the page, also when the server renders it. That
 * is why a piece is one file and works with Tailwind, with CSS modules or with
 * nothing at all.
 */

/**
 * Pieces live in Tailwind's `components` layer, so one utility class on a piece
 * wins over its own CSS. The order is named here because this style may be the
 * first one on the page.
 */
const LAYERS = '@layer theme,base,components,utilities;';

/** Colours come from the theme when there is one, and from the page's mode when there is none. */
const BASE = `:root{
--sp-press:245ms linear(0,.002 .8%,.02 2.5%,.05 4.2%,.09 5.8%,.16 8.3%,.367 15%,.465 18.3%,.553 21.7%,.63 25%,.697 28.3%,.753 31.7%,.8 35%,.847 39.2%,.891 44.2%,.922 49.2%,.948 55%,.966 60.8%,.979 67.5%,.989 75.8%,1);
--sp-move:440ms linear(0,.002 .8%,.018 2.5%,.047 4.2%,.086 5.8%,.182 9.2%,.4 15.8%,.505 19.2%,.6 22.5%,.683 25.8%,.754 29.2%,.813 32.5%,.861 35.8%,.9 39.2%,.937 43.3%,.963 47.5%,.983 52.5%,.997 58.3%,1.004 64.2%,1.006 71.7%,1);
--sp-pop:370ms linear(0,.008 1.7%,.029 3.3%,.062 5%,.103 6.7%,.202 10%,.454 17.5%,.56 20.8%,.657 24.2%,.741 27.5%,.796 30%,.858 33.3%,.908 36.7%,.947 40%,.976 43.3%,1.002 47.5%,1.019 52.5%,1.027 57.5%,1.026 66.7%,1);
--sp-settle:425ms linear(0,.005 1.7%,.02 3.3%,.042 5%,.085 7.5%,.176 11.7%,.379 20%,.476 24.2%,.565 28.3%,.628 31.7%,.685 35%,.735 38.3%,.779 41.7%,.825 45.8%,.87 50.8%,.905 55.8%,.932 60.8%,.954 66.7%,.972 73.3%,.984 80%,1);
--sp-loose:525ms linear(0,.003 .8%,.024 2.5%,.061 4.2%,.11 5.8%,.169 7.5%,.234 9.2%,.476 15%,.575 17.5%,.694 20.8%,.771 23.3%,.837 25.8%,.909 29.2%,.95 31.7%,.992 35%,1.014 37.5%,1.033 40.8%,1.043 44.2%,1.046 47.5%,1.042 53.3%,1.015 68.3%,1.005 76.7%,.999 88.3%,1);
--sp-out:cubic-bezier(.16,1,.3,1);
--sp-both:cubic-bezier(.77,0,.18,1);
}
@layer components{
.sp{
--sp-ink:var(--foreground,light-dark(oklch(.205 .016 260),oklch(.955 .005 260)));
--sp-paper:var(--background,light-dark(oklch(.968 .004 260),oklch(.17 .007 260)));
--sp-card:var(--card,light-dark(#fff,oklch(.213 .009 260)));
--sp-soft:var(--secondary,light-dark(oklch(.918 .007 260),oklch(.295 .012 260)));
--sp-line:var(--border,light-dark(oklch(.893 .007 260),oklch(.318 .012 260)));
--sp-edge:var(--input,light-dark(oklch(.625 .012 260),oklch(.545 .012 260)));
--sp-quiet:var(--muted-foreground,light-dark(oklch(.49 .014 260),oklch(.72 .014 260)));
--sp-tone:var(--primary,light-dark(oklch(.5 .2 262),oklch(.53 .2 262)));
--sp-on-tone:var(--primary-foreground,#fff);
--sp-tone-soft:var(--primary-soft,light-dark(oklch(.94 .028 262),oklch(.3 .075 262)));
--sp-tone-ink:var(--primary-ink,light-dark(oklch(.46 .17 262),oklch(.8 .1 262)));
--sp-good:var(--success,oklch(.53 .139 152));
--sp-good-ink:var(--success-ink,light-dark(oklch(.46 .121 152),oklch(.8 .12 152)));
--sp-bad:var(--destructive,oklch(.53 .2 26));
--sp-bad-ink:var(--destructive-ink,light-dark(oklch(.46 .17 26),oklch(.8 .114 26)));
--sp-ring:var(--ring,light-dark(oklch(.55 .19 262),oklch(.72 .145 262)));
--sp-1:var(--chart-1,light-dark(oklch(.58 .183 258),oklch(.625 .2 262)));
--sp-2:var(--chart-2,light-dark(oklch(.655 .134 92),oklch(.69 .141 92)));
--sp-3:var(--chart-3,light-dark(oklch(.475 .198 350),oklch(.535 .2 350)));
--sp-4:var(--chart-4,light-dark(oklch(.64 .2 145),oklch(.69 .15 155)));
--sp-5:var(--chart-5,light-dark(oklch(.46 .158 24),oklch(.535 .2 28)));
--sp-6:var(--chart-6,light-dark(oklch(.64 .109 195),oklch(.69 .108 178)));
--sp-7:var(--chart-7,light-dark(oklch(.46 .2 306),oklch(.54 .2 306)));
--sp-8:var(--chart-8,light-dark(oklch(.64 .177 47),oklch(.685 .152 52)));
}
:where(.sp,.sp *),.sp::before,.sp::after,.sp ::before,.sp ::after{box-sizing:border-box}
:where(.sp,.sp *):where(button,input,select,textarea){margin:0;border:0;border-radius:0;background:none;padding:0;font:inherit;letter-spacing:inherit;color:inherit}
:where(.sp,.sp *):where(button,label,summary,select):not(:disabled){cursor:pointer;-webkit-tap-highlight-color:transparent}
:where(.sp,.sp *):where(h1,h2,h3,h4,p,ul,ol,dl,dd,figure,blockquote){margin:0;padding:0}
:where(.sp,.sp *):where(ul,ol){list-style:none}
:where(.sp,.sp *):where(img,svg,canvas,video){display:block}
:where(.sp,.sp *):where(img,video){max-width:100%}
:where(.sp,.sp *):focus-visible{outline:2px solid var(--sp-ring);outline-offset:2px}
.sp-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;user-select:none}
table.sp-sr{display:block}
.sp-word{display:inline-block;white-space:pre}
.sp-letter{display:inline-block;white-space:pre}
[data-motion=paused] :is(.sp,.sp *),[data-motion=paused] .sp::before,[data-motion=paused] .sp::after,[data-motion=paused] .sp ::before,[data-motion=paused] .sp ::after{animation-play-state:paused!important}
}`;

export interface StyleProps {
  /** The name of the piece, once per page. */
  name: string;
  /** Plain CSS. Start every class with `sp-` and the name of the piece. */
  children: string;
}

/** Puts the CSS of a piece in the head of the page. */
export function Style({ name, children }: StyleProps) {
  return (
    <>
      <style href="sp" precedence="snitt">
        {`${LAYERS}${BASE}`}
      </style>
      <style href={`sp-${name}`} precedence="snitt">
        {`${LAYERS}@layer components{${children}}`}
      </style>
    </>
  );
}

/** Joins class names and leaves out what is empty. */
export function classes(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(' ');
}
