import { useState } from 'react';
import { AnimatedIcon, animatedIconNames, type AnimatedIconName } from '@snitt-ui/react/animated-icon';

export default function AnimatedIconBasic() {
  const [active, setActive] = useState<ReadonlySet<AnimatedIconName>>(new Set());

  function toggle(name: AnimatedIconName) {
    const next = new Set(active);
    if (!next.delete(name)) next.add(name);
    setActive(next);
  }

  return (
    <ul className="grid w-full grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-(--cut)">
      {animatedIconNames.map((name) => (
        <li key={name}>
          <button
            type="button"
            aria-pressed={active.has(name)}
            onClick={() => toggle(name)}
            className="sn-press sn-focus grid w-full cursor-pointer place-items-center gap-2 rounded-cut bg-card py-4 text-xs text-muted-foreground aria-pressed:sn-loose aria-pressed:text-foreground"
          >
            <AnimatedIcon name={name} active={active.has(name)} className="size-6" />
            {name}
          </button>
        </li>
      ))}
    </ul>
  );
}
