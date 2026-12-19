import type { CSSProperties, Ref } from 'react';
import { Pause, Play, Volume1, Volume2, VolumeX } from 'lucide-react';
import type { Content } from '../lib/types';
import { currentProgram, type SpNow } from '../lib/schedule';
import { usePlayer, type PlayerStatus } from '../contexts/PlayerContext';
import CoverArt from './CoverArt';
import Equalizer from './Equalizer';
import LiveBadge from './LiveBadge';

const STATUS: Record<PlayerStatus, { title: string; hint: string }> = {
  idle: { title: 'Ouvir ao vivo', hint: 'Toque para iniciar a transmissão' },
  loading: { title: 'Conectando…', hint: 'Sintonizando o sinal ao vivo' },
  playing: { title: 'Tocando ao vivo', hint: 'Toque para pausar' },
  error: { title: 'Sem conexão com o sinal', hint: 'Toque para tentar de novo' },
};

export function VolumeControl({ className = '', sliderClass = 'w-24' }: { className?: string; sliderClass?: string }) {
  const { volume, setVolume, muted, toggleMute, volumeLocked } = usePlayer();
  const shown = muted ? 0 : Math.round(volume * 100);
  const Icon = muted || volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={toggleMute}
        aria-label={muted ? 'Ativar som' : 'Silenciar'}
        aria-pressed={muted}
        className="grid size-10 shrink-0 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
      >
        <Icon className="size-5" aria-hidden="true" />
      </button>
      {volumeLocked ? (
        <span className="text-xs leading-tight text-white/50">Ajuste o volume pelos botões do aparelho</span>
      ) : (
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={shown}
          onChange={(e) => setVolume(Number(e.target.value) / 100)}
          aria-label="Volume"
          aria-valuetext={`${shown}%`}
          className={`rv-range min-w-0 ${sliderClass}`}
          style={{ '--val': `${shown}%` } as CSSProperties}
        />
      )}
    </div>
  );
}

export default function PlayerCard({ content, now, ref }: { content: Content; now: SpNow; ref?: Ref<HTMLElement> }) {
  const { status, active, toggle, track } = usePlayer();
  const program = currentProgram(content.programs, now);
  const playing = status === 'playing';
  const info = STATUS[status];

  return (
    <section
      ref={ref}
      id="ao-vivo"
      aria-label="Player ao vivo"
      className="relative flex scroll-mt-32 flex-col overflow-hidden rounded-[1.75rem] border border-white/12 bg-white/[0.06] shadow-[0_40px_80px_-40px_rgb(0_0_0/0.8)] lg:h-full"
    >
      {/* Luz ambiente a partir da capa atual */}
      {track.cover && (
        <img
          key={track.cover}
          src={track.cover}
          alt=""
          aria-hidden="true"
          className="rv-fade pointer-events-none absolute inset-0 size-full scale-150 object-cover opacity-30 blur-3xl"
        />
      )}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-deep/30 via-deep/50 to-deep/85" />

      <div className="relative flex h-full flex-col gap-4 p-4 sm:gap-5 sm:p-7 lg:gap-4 xl:p-8">
        <div className="flex items-center justify-between gap-4">
          <LiveBadge />
          <p className="min-w-0 truncate text-right text-[0.7rem] font-medium uppercase tracking-[0.2em] text-white/65">
            {program ? program.name : content.schedule.empty_text}
          </p>
        </div>

        {/* No celular, capa e música ficam lado a lado para o botão de ouvir aparecer sem rolar. */}
        <div className="flex min-h-0 flex-1 items-center justify-center gap-4 sm:gap-7">
          <CoverArt
            src={track.cover}
            alt={track.isSong ? `Capa de ${track.title}` : ''}
            content={content}
            className="w-[6.75rem] sm:w-[42%] sm:max-w-[18rem] lg:max-h-full"
          />
          <div className="min-w-0 flex-1 text-left">
            <p className="text-[0.66rem] font-medium uppercase tracking-[0.3em] text-white/50">
              {track.isSong ? 'Tocando agora' : 'Você está ouvindo'}
            </p>
            <div aria-live="polite" aria-atomic="true">
              <h2
                key={track.title}
                className="rv-fade mt-1.5 line-clamp-3 font-display text-[clamp(1.35rem,2.1vw,1.95rem)] font-medium leading-[1.12] text-white sm:mt-2"
              >
                {track.title}
              </h2>
              {track.artist && (
                <p key={track.artist} className="rv-fade mt-1.5 line-clamp-2 text-base text-white/70 sm:mt-2 sm:text-lg">
                  {track.artist}
                </p>
              )}
            </div>
            <Equalizer active={playing} bars={22} className="mt-3 h-6 w-fit max-w-full overflow-hidden sm:mt-5 sm:h-9" />
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-[1.6rem] border border-white/10 bg-black/30 p-2.5 backdrop-blur-md sm:flex-row sm:items-center sm:gap-3 sm:rounded-full sm:p-2">
          <button
            type="button"
            onClick={toggle}
            aria-label={active ? 'Pausar a transmissão ao vivo' : 'Tocar a rádio ao vivo'}
            className="group flex h-[4.25rem] w-full min-w-0 items-center gap-3.5 rounded-full bg-white pl-2 pr-6 text-left text-deep shadow-[0_14px_40px_-10px_rgb(255_255_255/0.6)] transition-transform hover:scale-[1.015] active:scale-[0.98] sm:h-16 sm:flex-1"
          >
            <span className="relative grid size-[3.25rem] shrink-0 place-items-center rounded-full bg-live text-white sm:size-12">
              {status === 'idle' && (
                <span className="rv-ping absolute inset-0 rounded-full bg-live" style={{ animation: 'rv-ping 2.2s ease-out infinite' }} />
              )}
              {status === 'loading' && <span className="absolute -inset-1 animate-spin rounded-full border-2 border-live/25 border-t-live" />}
              {active ? (
                <Pause className="relative size-6 fill-current" aria-hidden="true" />
              ) : (
                <Play className="relative ml-0.5 size-6 fill-current" aria-hidden="true" />
              )}
            </span>
            <span className="min-w-0 flex-1" role="status">
              <span className={`block truncate text-[1.15rem] font-semibold leading-tight ${status === 'error' ? 'text-live' : ''}`}>{info.title}</span>
              <span className="block truncate text-[0.8rem] text-deep/60">{info.hint}</span>
            </span>
          </button>
          <VolumeControl className="px-1.5 sm:shrink-0 sm:px-0 sm:pr-3" sliderClass="flex-1 sm:w-24 sm:flex-none xl:w-28" />
        </div>
      </div>
    </section>
  );
}
