import { Pause, Play } from 'lucide-react';
import type { Content } from '../lib/types';
import { WRAP } from '../lib/content';
import { usePlayer } from '../contexts/PlayerContext';
import CoverArt from './CoverArt';
import Equalizer from './Equalizer';
import { VolumeControl } from './PlayerCard';

/** Barra fixa que acompanha a rolagem quando o player principal sai da tela. */
export default function MiniPlayer({ content, visible }: { content: Content; visible: boolean }) {
  const { status, active, toggle, track } = usePlayer();
  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-white/12 bg-deep/92 pb-[env(safe-area-inset-bottom)] text-white backdrop-blur-xl transition-transform duration-500 ${
        visible ? 'translate-y-0' : 'pointer-events-none translate-y-full'
      }`}
      style={{ visibility: visible ? 'visible' : 'hidden', transitionProperty: 'transform, visibility' }}
    >
      <div className={`${WRAP} flex h-[4.25rem] items-center gap-3 sm:gap-4`}>
        <CoverArt src={track.cover} alt="" content={content} compact className="size-11" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 truncate text-sm font-semibold">
            <span className="size-1.5 shrink-0 rounded-full bg-live" />
            <span className="truncate">{track.title}</span>
          </p>
          <p className="truncate text-xs text-white/60">{track.artist || 'Ao vivo'}</p>
        </div>
        <Equalizer active={status === 'playing'} bars={12} className="hidden h-6 sm:flex" />
        <VolumeControl className="hidden md:flex" sliderClass="w-28" />
        <button
          type="button"
          onClick={toggle}
          tabIndex={visible ? 0 : -1}
          aria-label={active ? 'Pausar a transmissão ao vivo' : 'Tocar a rádio ao vivo'}
          className="relative grid size-11 shrink-0 place-items-center rounded-full bg-white text-deep transition-transform hover:scale-105 active:scale-95"
        >
          {status === 'loading' && <span className="absolute -inset-1 animate-spin rounded-full border-2 border-white/20 border-t-white" />}
          {active ? <Pause className="size-5 fill-current" aria-hidden="true" /> : <Play className="ml-0.5 size-5 fill-current" aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
