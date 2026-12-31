import { AspectRatio } from '@snitt-ui/react/aspect-ratio';

// A frame stands in for a map service. It brings its own colours, as a real one does.
const map = `<body style="margin:0;background:whitesmoke">
<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" style="display:block;font:600 15px system-ui">
<path d="M0 230C90 200 150 260 250 225S350 190 400 200V300H0Z" fill="lightblue"/>
<path d="M-10 120H410M140 -10V225M300 -10V205M-10 40L410 75" stroke="white" stroke-width="14" fill="none"/>
<circle cx="140" cy="120" r="11" fill="crimson" stroke="white" stroke-width="4"/>
<text x="160" y="105" fill="black">Nordlund &amp; Co</text>
</svg>`;

export default function AspectRatioEmbed() {
  return (
    <AspectRatio ratio={4 / 3} className="max-w-sm">
      <iframe title="Map to the Umeå shop" className="rounded-lg border-0 scheme-light" srcDoc={map} />
    </AspectRatio>
  );
}
