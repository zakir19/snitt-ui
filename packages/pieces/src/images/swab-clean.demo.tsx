import type { PieceMeta } from '../kit/meta.ts';
import { Scroller } from '../kit/scroller.tsx';
import { SwabClean } from './swab-clean.tsx';

export const meta: PieceMeta = {
  title: 'Swab clean',
  summary: 'The picture sits under yellowed varnish, and scrolling rolls a cotton swab across it that leaves clean colour behind and turns brown.',
  play: 'scroll',
  mood: 'loud',
  tags: ['image', 'scroll', 'restoration', 'reveal', 'painting'],
  height: 440,
};

function Harbour() {
  return (
    <svg viewBox="0 0 320 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A painting of a red boat house by a blue bay, with white boats">
      <path fill="#57a8e6" d="M0 0h320v230H0z" />
      <path fill="#fff" d="M24 86c4-22 34-26 42-10 14-14 40-6 38 12 16 0 22 16 8 22H30c-16-4-18-20-6-24zM196 46c6-18 30-18 36-4 14-6 30 4 26 16 14 2 14 16 0 17h-62c-14-4-13-24 0-29z" />
      <path fill="#3f78a8" d="M0 214c50-60 92-66 130-22 40-44 100-56 190 0v40H0z" />
      <path fill="#2e8b57" d="M0 226c44-30 92-22 130 4v10H0z" />
      <path fill="#1f7fc4" d="M0 232h320v168H0z" />
      <path stroke="#bfe8ff" strokeWidth="5" strokeLinecap="round" d="M20 270h52M120 252h40M206 292h70M40 330h34M146 356h66M250 340h44M30 376h70" />
      <path fill="#d63a2c" d="M176 164l52-38 52 38v82H176z" />
      <path fill="#7d1d16" d="M168 166l60-46 60 46-8 8-52-40-52 40z" />
      <path fill="#fff6df" d="M192 184h24v26h-24zM240 184h24v26h-24zM214 214h28v32h-28z" />
      <path stroke="#7a4a22" strokeWidth="7" d="M168 248h124M182 248v30M230 248v36M278 248v30" />
      <path fill="#fff" d="M82 190v100H30zM92 212v78h34z" />
      <path stroke="#4a3018" strokeWidth="4" d="M87 182v114" />
      <path fill="#f2b32c" d="M26 294h112l-20 24H44z" />
      <circle cx="270" cy="96" r="22" fill="#ffd23e" />
    </svg>
  );
}

export default function Demo() {
  return (
    <Scroller label="A painting being cleaned" height={400} style={{ maxWidth: 340, paddingInline: 20 }}>
      <div style={{ display: 'grid', justifyItems: 'center', paddingTop: 14 }}>
        <SwabClean>
          <Harbour />
        </SwabClean>
      </div>
    </Scroller>
  );
}
