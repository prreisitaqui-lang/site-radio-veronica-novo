import type { Content } from '../lib/types';
import { DEFAULT_LOGO } from '../lib/content';

/** Logo oficial: a enviada pelo painel ou, na falta dela, a oficial embutida no site. */
export const logoOf = (content: Content) => content.brand.logo_url || DEFAULT_LOGO;

export function BrandMark({ content, imgClass = 'h-10' }: { content: Content; imgClass?: string }) {
  return <img src={logoOf(content)} alt={content.brand.name} decoding="async" className={`w-auto max-w-full object-contain ${imgClass}`} />;
}

/** Órbitas decorativas: um aceno à identidade da marca, sem substituir a logo. */
export function Orbits({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 800 800" fill="none" aria-hidden="true" className={className}>
      <ellipse cx="400" cy="400" rx="380" ry="132" stroke="white" strokeOpacity="0.14" transform="rotate(-18 400 400)" />
      <ellipse cx="400" cy="400" rx="300" ry="92" stroke="white" strokeOpacity="0.09" transform="rotate(-18 400 400)" />
      <ellipse cx="400" cy="400" rx="340" ry="112" stroke="var(--color-live)" strokeOpacity="0.75" strokeWidth="1.6" transform="rotate(-18 400 400)" />
      <circle cx="722" cy="292" r="5" fill="var(--color-live)" />
    </svg>
  );
}
