import type { Content } from '../lib/types';
import { WRAP } from '../lib/content';
import { currentProgram, nextProgram, onAirProgress, type SpNow } from '../lib/schedule';
import LiveBadge from './LiveBadge';

export default function ScheduleSection({ content, now }: { content: Content; now: SpNow }) {
  const { about } = content;
  const hasAbout = !!(about.title || about.text);
  const hasPrograms = content.programs.length > 0;
  if (!hasPrograms && !hasAbout) return null;

  const current = currentProgram(content.programs, now);
  const progress = current ? onAirProgress(current, now) ?? 0 : 0;
  const next = nextProgram(content.programs, now);

  return (
    // Folha clara de cantos arredondados que sobe sobre o azul do topo e recebe o azul da base.
    <section
      id="programacao"
      aria-labelledby={hasPrograms ? 'programacao-titulo' : undefined}
      className="relative z-10 -mt-12 scroll-mt-24 rounded-t-[2.5rem] bg-white pb-24 pt-9 text-ink shadow-[0_-30px_70px_-30px_rgb(0_0_0/0.55)] sm:rounded-t-[3rem] sm:pb-28 sm:pt-11 lg:pb-32 lg:pt-12"
      style={{ backgroundImage: 'linear-gradient(180deg, color-mix(in oklab, var(--color-brand) 9%, #fff) 0, #fff 15rem)' }}
    >
      <div className={WRAP}>
        {hasPrograms && (
          <>
            <div className="flex items-center justify-between gap-4">
              <h2 id="programacao-titulo" className="flex items-center gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-ink/60">
                <span className="h-px w-8 bg-live" />
                Programação
              </h2>
              <p className="text-right text-[0.8rem] text-ink/60">
                Horário de Brasília · <span className="font-semibold tabular-nums text-ink">{now.label}</span>
              </p>
            </div>

            {/* Faixa compacta: programa no ar à esquerda, próximo programa à direita */}
            <div className="relative mt-4 overflow-hidden rounded-[1.5rem] bg-deep text-white shadow-[0_24px_50px_-30px_rgb(6_18_51/0.8)]">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_160%_at_0%_0%,color-mix(in_oklab,var(--color-brand)_45%,transparent),transparent_70%)]" />
              <div className="relative grid md:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                <div className="min-w-0 p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    {current ? (
                      <LiveBadge label="No ar agora" />
                    ) : (
                      <span className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-white/60">Agora</span>
                    )}
                    {current && (
                      <p className="shrink-0 text-[0.95rem] font-medium tabular-nums text-white/75">
                        {current.start} – {current.end}
                      </p>
                    )}
                  </div>
                  <p className="mt-3 text-[clamp(1.2rem,2.1vw,1.7rem)] font-semibold uppercase leading-tight tracking-[0.06em]">
                    {current ? current.name : content.schedule.empty_text || content.brand.name}
                  </p>
                  {current && (
                    <div
                      className="mt-4 h-1 overflow-hidden rounded-full bg-white/15"
                      role="progressbar"
                      aria-label="Andamento do programa atual"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(progress * 100)}
                    >
                      <div className="h-full rounded-full bg-white transition-[width] duration-1000" style={{ width: `${Math.max(2, progress * 100)}%` }} />
                    </div>
                  )}
                </div>

                {next && (
                  <div className="min-w-0 border-t border-white/12 bg-white/[0.05] p-5 sm:p-6 md:border-l md:border-t-0">
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <p className="whitespace-nowrap text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-white/60">Próximo programa</p>
                      <p className="shrink-0 text-[0.95rem] font-medium tabular-nums text-white/75">
                        {next.dayLabel && <span className="capitalize">{next.dayLabel} · </span>}
                        {next.program.start} – {next.program.end}
                      </p>
                    </div>
                    <p className="mt-3 text-[clamp(1.05rem,1.6vw,1.3rem)] font-semibold uppercase leading-tight tracking-[0.06em] text-white/90">
                      {next.program.name}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* A emissora: texto solto na página, fora do quadro azul */}
        {hasAbout && (
          <div className={`grid gap-x-14 gap-y-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start ${hasPrograms ? 'mt-12 sm:mt-14 lg:mt-16' : ''}`}>
            <div>
              {about.label && (
                <p className="flex items-center gap-3 text-[0.7rem] font-semibold uppercase tracking-[0.3em] text-ink/55">
                  <span className="h-px w-8 bg-live" />
                  {about.label}
                </p>
              )}
              {about.title && (
                <h2 className="mt-3 max-w-xl font-display text-[clamp(1.7rem,3.2vw,2.7rem)] font-medium leading-[1.1] tracking-tight">
                  {about.title}
                </h2>
              )}
            </div>
            {about.text && <p className="max-w-2xl whitespace-pre-line text-[1.05rem] leading-relaxed text-ink/70 lg:pt-8 lg:text-lg">{about.text}</p>}
          </div>
        )}
      </div>
    </section>
  );
}
