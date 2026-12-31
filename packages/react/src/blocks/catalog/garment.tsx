/** Flat drawings that stand in for your own product photos. */
export type Shape = 'shell' | 'down' | 'vest' | 'base' | 'hoodie' | 'fleece' | 'trousers' | 'socks' | 'beanie' | 'gloves' | 'mittens' | 'cap';

const TORSO = 'M70 52 88 45h24l18 7 6 46 3 68q-39 6-78 0l3-68Z';
const ARMS = 'M70 52c-13 3-19 9-21 18l-19 78 19 5 20-63ZM130 52c13 3 19 9 21 18l19 78-19 5-20-63Z';
const CUFFS = 'M32 139l19 5-2 9-19-5ZM168 139l-19 5 2 9 19-5Z';
const HEM = 'M61 156q39 6 78 0l0 10q-39 6-78 0Z';
const HOOD = 'M82 48C77 20 123 20 118 48l-9 9H91Z';
const COLLAR = 'M86 46q14 12 28 0l1-10q-15-6-30 0Z';
const LEGS = 'M68 34h64l5 40 6 96h-30l-13-78-13 78H57l6-96Z';

const dark = (d: string, strength = 0.18) => <path d={d} fill="black" opacity={strength} />;
const seam = (d: string, width = 2) => (
  <path d={d} fill="none" stroke="black" strokeOpacity="0.42" strokeWidth={width} strokeLinecap="round" />
);

function drawing(shape: Shape, paint: string) {
  const body = (d: string) => <path d={d} fill={paint} style={{ transition: 'fill 200ms' }} />;
  switch (shape) {
    case 'shell':
    case 'down':
    case 'hoodie':
    case 'fleece':
    case 'base':
      return (
        <>
          {body(ARMS)}
          {dark(ARMS, 0.14)}
          {shape === 'shell' || shape === 'hoodie' ? body(HOOD) : null}
          {shape === 'shell' || shape === 'hoodie' ? dark('M90 45c-2-15 22-15 20 0l-5 8H95Z', 0.3) : null}
          {body(TORSO)}
          {shape === 'down' || shape === 'fleece' ? body(COLLAR) : null}
          {shape === 'down' || shape === 'fleece' ? dark(COLLAR, 0.12) : null}
          {shape === 'base' ? dark('M87 45q13 14 26 0l-4-1q-9 10-18 0Z', 0.45) : null}
          {shape === 'down' ? seam('M66 74h68M64 94h72M63 114h74M63 134h74M100 48v112') : null}
          {shape === 'shell' ? seam('M100 56v106', 3) : null}
          {shape === 'shell' ? seam('M109 76l17-4M78 116l-5 24M122 116l5 24') : null}
          {shape === 'fleece' ? seam('M100 48v46', 3) : null}
          {shape === 'fleece' ? seam('M70 98h60M80 118v22M120 118v22') : null}
          {shape === 'hoodie' ? seam('M76 126h48l8 22H68Z') : null}
          {shape === 'hoodie' ? seam('M94 58v18M106 58v18') : null}
          {dark(CUFFS, 0.3)}
          {dark(HEM, 0.2)}
        </>
      );
    case 'vest':
      return (
        <>
          {body(TORSO)}
          {body(COLLAR)}
          {dark(COLLAR, 0.12)}
          {dark('M70 52C81 66 79 90 64 98ZM130 52c-11 14-9 38 6 46Z', 0.3)}
          {seam('M100 48v112', 3)}
          {seam('M76 118l-4 22M124 118l4 22M66 92h68')}
          {dark(HEM, 0.2)}
        </>
      );
    case 'trousers':
      return (
        <>
          {body(LEGS)}
          {dark('M68 34h64l1 12H67Z', 0.25)}
          {seam('M100 46v44M76 52q4 16-8 22M124 52q-4 16 8 22')}
          {dark('M58 160h30l-1 10H57ZM112 160h30l1 10h-30Z', 0.3)}
        </>
      );
    case 'socks':
      return (
        <>
          {body('M58 34h34v84l-35 38c-9 10-26 10-30-2s4-24 12-28l19-18Z')}
          {body('M120 34h34v84l-35 38c-9 10-26 10-30-2s4-24 12-28l19-18Z')}
          {dark('M58 34h34v18H58ZM120 34h34v18h-34Z', 0.3)}
          {dark('M27 154c6 10 20 11 30 2l-17-22c-10 5-16 13-13 20ZM89 154c6 10 20 11 30 2l-17-22c-10 5-16 13-13 20Z', 0.25)}
        </>
      );
    case 'beanie':
      return (
        <>
          <circle cx="100" cy="48" r="17" fill={paint} />
          <circle cx="100" cy="48" r="17" fill="black" opacity="0.2" />
          {body('M54 134c0-56 22-80 46-80s46 24 46 80Z')}
          {body('M48 126h104v36H48Z')}
          {dark('M48 126h104v36H48Z', 0.14)}
          {seam('M64 132v24M80 132v24M96 132v24M112 132v24M128 132v24M144 132v24', 3)}
        </>
      );
    case 'gloves':
      return (
        <>
          {body('M66 146V88l-18 17c-12 6-24-7-17-18l33-40q8-10 26-10h28q30 0 30 30v79Z')}
          {dark('M63 140h88v30H63Z', 0.25)}
          {seam('M94 40v46M118 40v46M70 146v18M86 146v18M102 146v18M118 146v18M134 146v18')}
        </>
      );
    case 'mittens':
      return (
        <>
          {body('M68 150v-44c-32-6-42-40-22-46 14-4 16 20 24 18 2-32 18-46 40-46 28 0 40 22 40 52v66Z')}
          {dark('M62 142h94v28H62Z', 0.25)}
          {seam('M70 78q4 14 16 22')}
        </>
      );
    case 'cap':
      return (
        <>
          {body('M44 122c0-42 24-62 54-62s54 20 54 62Z')}
          {body('M112 122h72c2 14-20 20-72 12Z')}
          {dark('M112 122h72c2 14-20 20-72 12Z', 0.28)}
          {seam('M98 62v60M98 62q-30 14-30 60M98 62q30 14 30 60')}
          <circle cx="98" cy="60" r="5" fill="black" opacity="0.3" />
        </>
      );
  }
}

export function Garment({ shape, paint, className }: { shape: Shape; paint: string; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" className={className}>
      <ellipse cx="100" cy="182" rx="56" ry="3.5" fill="black" opacity="0.1" />
      {drawing(shape, paint)}
    </svg>
  );
}
