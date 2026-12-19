import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import LiveBadge from './LiveBadge';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Content, Photo } from '../lib/types';
import { currentProgram, nextProgram, type SpNow } from '../lib/schedule';
import { stripDots } from '../lib/content';
import { Orbits, logoOf } from './Brand';

type Slide =
  | { id: string; kind: 'logo'; label: string }
  | { id: string; kind: 'schedule'; label: string }
  | { id: string; kind: 'photo'; label: string; photo: Photo };

function LogoSlide({ content }: { content: Content }) {
  const { name, slogan, tagline } = content.brand;
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 overflow-hidden px-8 pb-12 pt-8 text-center">
      <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_35%,color-mix(in_oklab,var(--color-brand)_38%,transparent),transparent_70%)]" />
      <Orbits className="absolute left-1/2 top-1/2 w-[135%] max-w-none -translate-x-1/2 -translate-y-1/2" />
      <img
        src={logoOf(content)}
        alt={name}
        decoding="async"
        className="relative max-h-[45%] max-w-[68%] object-contain drop-shadow-[0_18px_40px_rgb(0_0_0/0.45)]"
      />
      <div className="relative">
        {slogan && <p className="font-display text-[clamp(1.05rem,2vw,1.5rem)] italic text-white/90">{slogan}</p>}
        {tagline && (
          <p className="mt-3 text-[0.66rem] font-medium uppercase tracking-[0.3em] text-white/55 sm:text-[0.72rem]">{tagline}</p>
        )}
      </div>
    </div>
  );
}

function ScheduleSlide({ content, now }: { content: Content; now: SpNow }) {
  // Só o programa que está no ar; muda sozinho quando chega o horário do próximo.
  const current = currentProgram(content.programs, now);
  const next = nextProgram(content.programs, now);
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden px-6 pb-12 pt-8 text-center sm:px-10">
      <div className="absolute inset-0 bg-[radial-gradient(80%_60%_at_100%_0%,color-mix(in_oklab,var(--color-brand)_30%,transparent),transparent_70%)]" />
      <div className="relative">
        {current ? (
          <LiveBadge label="No ar agora" />
        ) : (
          <span className="text-[0.68rem] font-semibold uppercase tracking-[0.26em] text-white/60">Agora</span>
        )}
      </div>
      <p className="relative mt-6 text-[clamp(1.6rem,3.3vw,2.9rem)] font-semibold uppercase leading-[1.12] tracking-[0.07em] text-white">
        {current ? current.name : content.schedule.empty_text || content.brand.name}
      </p>
      {current && (
        <p className="relative mt-4 font-display text-[clamp(1.15rem,2vw,1.6rem)] italic tabular-nums text-white/85">
          {current.start} – {current.end}
        </p>
      )}
      {next && (
        <div className="relative mt-6 w-full max-w-sm border-t border-white/15 pt-5">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.26em] text-white/55">Próximo programa</p>
          <p className="mt-1.5 text-[0.95rem] font-semibold uppercase tracking-[0.07em] text-white">{next.program.name}</p>
          <p className="mt-0.5 text-sm tabular-nums text-white/70">
            {next.dayLabel && <span className="capitalize">{next.dayLabel} · </span>}
            {next.program.start} – {next.program.end}
          </p>
        </div>
      )}
      <p className="relative mt-5 text-[0.62rem] uppercase tracking-[0.24em] text-white/50">Horário de Brasília · {now.label}</p>
    </div>
  );
}

function PhotoSlide({ photo, eager, fallbackAlt }: { photo: Photo; eager: boolean; fallbackAlt: string }) {
  return (
    <figure className="absolute inset-0 overflow-hidden bg-black/40">
      <img
        src={photo.url}
        alt=""
        aria-hidden="true"
        loading={eager ? 'eager' : 'lazy'}
        className="absolute inset-0 size-full scale-110 object-cover opacity-45 blur-2xl"
      />
      {/* object-contain: a proporção original da foto é sempre preservada */}
      <img
        src={photo.url}
        alt={photo.caption || fallbackAlt}
        width={photo.width || undefined}
        height={photo.height || undefined}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        className="absolute inset-0 size-full object-contain"
      />
      {photo.caption && (
        <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-6 pb-12 pt-16 text-center text-sm leading-snug text-white sm:text-base">
          {photo.caption}
        </figcaption>
      )}
    </figure>
  );
}

export default function Carousel({ content, now }: { content: Content; now: SpNow }) {
  const slides = useMemo<Slide[]>(() => {
    const list: Slide[] = [
      { id: 'logo', kind: 'logo', label: 'Logo' },
      { id: 'schedule', kind: 'schedule', label: 'No ar agora' },
    ];
    content.carousel.photos
      .filter((p) => p.active && p.url)
      .forEach((photo, i) => list.push({ id: photo.id, kind: 'photo', label: photo.caption || `Foto ${i + 1}`, photo }));
    return list;
  }, [content.carousel.photos]);

  const count = slides.length;
  const interval = content.carousel.interval;
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [dir, setDir] = useState<'next' | 'prev'>('next');
  const [hovered, setHovered] = useState(false);
  const [hidden, setHidden] = useState(false);
  const startX = useRef<number | null>(null);

  const go = (target: number, direction: 'next' | 'prev') => {
    const t = ((target % count) + count) % count;
    if (t === index) return;
    setPrev(index);
    setDir(direction);
    setIndex(t);
  };

  useEffect(() => {
    if (index >= count) {
      setIndex(0);
      setPrev(null);
    }
  }, [index, count]);

  useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState !== 'visible');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const paused = hovered || hidden;

  useEffect(() => {
    if (count < 2 || paused) return;
    const t = window.setTimeout(() => go(index + 1, 'next'), interval * 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, count, paused, interval]);

  const current = Math.min(index, count - 1);

  return (
    <section
      aria-roledescription="carrossel"
      aria-label="Destaques da rádio"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(current + 1, 'next');
        if (e.key === 'ArrowLeft') go(current - 1, 'prev');
      }}
      onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onPointerDown={(e) => {
        startX.current = e.clientX;
      }}
      onPointerUp={(e) => {
        if (startX.current === null) return;
        const dx = e.clientX - startX.current;
        startX.current = null;
        if (Math.abs(dx) > 44) go(current + (dx < 0 ? 1 : -1), dx < 0 ? 'next' : 'prev');
      }}
      onPointerCancel={() => {
        startX.current = null;
      }}
      className="group relative h-[30rem] touch-pan-y select-none overflow-hidden rounded-[1.75rem] border border-white/12 bg-white/[0.05] shadow-[0_40px_80px_-40px_rgb(0_0_0/0.8)] sm:h-[32rem] lg:h-full"
    >
      {slides.map((slide, i) => (
        <div
          key={slide.id}
          className="rv-slide"
          data-state={i === current ? 'active' : i === prev ? 'leaving' : 'idle'}
          data-dir={dir}
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} de ${count}: ${slide.label}`}
          aria-hidden={i !== current}
        >
          {slide.kind === 'logo' && <LogoSlide content={content} />}
          {slide.kind === 'schedule' && <ScheduleSlide content={content} now={now} />}
          {slide.kind === 'photo' && (
            <PhotoSlide
              photo={slide.photo}
              eager={i === current || i === (current + 1) % count}
              fallbackAlt={`Foto — ${stripDots(content.brand.name)}`}
            />
          )}
        </div>
      ))}

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Slide anterior"
            onClick={() => go(current - 1, 'prev')}
            className="absolute left-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/35 text-white/85 opacity-70 backdrop-blur-md transition hover:bg-black/55 hover:opacity-100 focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Próximo slide"
            onClick={() => go(current + 1, 'next')}
            className="absolute right-3 top-1/2 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black/35 text-white/85 opacity-70 backdrop-blur-md transition hover:bg-black/55 hover:opacity-100 focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
          >
            <ChevronRight className="size-5" aria-hidden="true" />
          </button>

          <div className="absolute inset-x-0 bottom-3 z-10 flex items-center justify-center gap-1.5">
            {slides.map((slide, i) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Ir para o slide ${i + 1}: ${slide.label}`}
                aria-current={i === current}
                onClick={() => go(i, i > current ? 'next' : 'prev')}
                className="group/dot flex h-6 items-center"
              >
                <span
                  className={`relative block h-[3px] overflow-hidden rounded-full transition-all duration-500 ${
                    i === current ? 'w-9 bg-white/30' : 'w-3.5 bg-white/30 group-hover/dot:bg-white/60'
                  }`}
                >
                  {i === current && (
                    <span
                      key={`${current}-${paused}`}
                      className="absolute inset-0 origin-left rounded-full bg-white"
                      style={
                        (paused
                          ? {}
                          : { animation: `rv-progress ${interval}s linear both` }) as CSSProperties
                      }
                    />
                  )}
                </span>
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
