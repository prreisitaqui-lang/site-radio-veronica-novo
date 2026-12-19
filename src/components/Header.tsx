import { ArrowUpRight, Globe, Pause, Play } from 'lucide-react';
import type { Content } from '../lib/types';
import { WRAP, displayDomain } from '../lib/content';
import { usePlayer } from '../contexts/PlayerContext';
import { BrandMark } from './Brand';

export default function Header({ content }: { content: Content }) {
  const { active, status, toggle } = usePlayer();
  const { brand } = content;
  const hasPrograms = content.programs.length > 0;
  const hasContact = !!(content.contact.whatsapp_url || content.contact.facebook_url || content.contact.instagram_url);

  return (
    <header className="sticky top-0 z-40 bg-deep">
      <div className="border-b border-white/10 bg-black/45">
        <div className={`${WRAP} flex h-9 items-center justify-between gap-4`}>
          <p className="flex min-w-0 items-center gap-2 text-[0.66rem] font-medium uppercase tracking-[0.2em] text-white/70">
            <span className="size-1.5 shrink-0 rounded-full bg-live" />
            <span className="sm:hidden">Ao vivo</span>
            <span className="hidden truncate sm:inline">{brand.tagline}</span>
          </p>
          {brand.site_url && (
            <a
              href={brand.site_url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex shrink-0 items-center gap-1.5 text-[0.8rem] font-medium tracking-wide text-white transition-colors hover:text-white/75"
            >
              <Globe className="size-3.5 text-white/60" aria-hidden="true" />
              {displayDomain(brand.site_url)}
              <ArrowUpRight className="size-3.5 text-white/60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      <div className="border-b border-white/10 shadow-[0_10px_30px_-18px_rgb(0_0_0/0.8)]">
        <div className={`${WRAP} flex h-16 items-center justify-between gap-4`}>
          <a href="#topo" aria-label={`${brand.name} — início`} className="flex min-w-0 items-center text-white">
            <BrandMark content={content} imgClass="h-[3.25rem] sm:h-14" />
          </a>

          <nav aria-label="Seções da página" className="hidden items-center gap-9 text-[0.8rem] font-medium uppercase tracking-[0.2em] text-white/70 md:flex">
            <a href="#ao-vivo" className="transition-colors hover:text-white">Ao vivo</a>
            {hasPrograms && <a href="#programacao" className="transition-colors hover:text-white">Programação</a>}
            {hasContact && <a href="#contato" className="transition-colors hover:text-white">Contato</a>}
          </nav>

          <button
            type="button"
            onClick={toggle}
            aria-label={active ? 'Pausar a transmissão ao vivo' : 'Ouvir a rádio ao vivo'}
            className="inline-flex h-11 shrink-0 items-center gap-2.5 rounded-full bg-white pl-1.5 pr-4 text-[0.95rem] font-semibold text-deep shadow-[0_8px_24px_-8px_rgb(255_255_255/0.55)] transition-transform hover:scale-[1.03] active:scale-95"
          >
            <span className="grid size-8 place-items-center rounded-full bg-live text-white">
              {status === 'loading' ? (
                <span className="size-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : active ? (
                <Pause className="size-4 fill-current" aria-hidden="true" />
              ) : (
                <Play className="ml-0.5 size-4 fill-current" aria-hidden="true" />
              )}
            </span>
            {active ? 'Pausar' : 'Ouvir ao vivo'}
          </button>
        </div>
      </div>
    </header>
  );
}
