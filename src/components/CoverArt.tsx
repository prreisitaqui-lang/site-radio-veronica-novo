import { useEffect, useState } from 'react';
import type { Content } from '../lib/types';
import { Orbits, logoOf } from './Brand';

/** Capa da música. Sem capa disponível, mostra a logo oficial ou o nome da rádio. */
export default function CoverArt({
  src,
  alt,
  content,
  className = '',
  compact = false,
}: {
  src: string;
  alt: string;
  content: Content;
  className?: string;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  return (
    <div
      className={`relative aspect-square shrink-0 overflow-hidden bg-deep ring-1 ring-white/15 ${
        compact ? 'rounded-lg' : 'rounded-2xl shadow-[0_30px_60px_-20px_rgb(0_0_0/0.7)]'
      } ${className}`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(120%_120%_at_20%_0%,var(--color-brand),var(--color-deep)_62%)]" />
      <Orbits className="absolute inset-[-12%] size-[124%]" />
      <div className="absolute inset-0 grid place-items-center p-[14%]">
        <img src={logoOf(content)} alt="" className="max-h-full max-w-full object-contain" />
      </div>
      {src && !failed && (
        <img
          key={src}
          src={src}
          alt={alt}
          decoding="async"
          onError={() => setFailed(true)}
          className="rv-fade absolute inset-0 size-full object-cover"
        />
      )}
    </div>
  );
}
