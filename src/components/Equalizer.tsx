import type { CSSProperties } from 'react';

/** Barras sutis que se movem apenas durante a reprodução. */
export default function Equalizer({ active, bars = 30, className = '' }: { active: boolean; bars?: number; className?: string }) {
  return (
    <div className={`rv-eq flex items-end gap-[3px] ${className}`} data-active={active} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => (
        <span
          key={i}
          className="rv-eq-bar w-[3px] shrink-0 rounded-full bg-white"
          style={
            {
              height: `${38 + ((i * 29) % 62)}%`,
              opacity: active ? 0.75 : 0.28,
              '--d': `${0.75 + ((i * 37) % 9) / 10}s`,
              '--o': `-${((i * 53) % 10) / 10}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
