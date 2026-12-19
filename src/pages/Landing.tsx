import { useEffect, useMemo, useRef, useState } from 'react';
import type { Content } from '../lib/types';
import { BASE_CONTENT, WRAP, applyFavicon, applyTheme, fetchPublished, mergeContent, readCachedContent, withOfficialLogo } from '../lib/content';
import { spNow } from '../lib/schedule';
import { PlayerProvider, usePlayer } from '../contexts/PlayerContext';
import Header from '../components/Header';
import Carousel from '../components/Carousel';
import PlayerCard from '../components/PlayerCard';
import MiniPlayer from '../components/MiniPlayer';
import ScheduleSection from '../components/ScheduleSection';
import ContactSection from '../components/ContactSection';
import Footer from '../components/Footer';
import { Orbits } from '../components/Brand';

/** Barra de espaço toca/pausa, como nos grandes players. */
function Shortcuts() {
  const { toggle } = usePlayer();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName))) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);
  return null;
}

function StageSkeleton() {
  return (
    <div className="rv-stage mt-6 grid gap-5 lg:mt-7 lg:grid-cols-2 lg:gap-6" role="status" aria-label="Carregando a rádio">
      <div className="rv-skeleton order-2 h-[30rem] rounded-[1.75rem] border border-white/10 lg:order-1 lg:h-full" />
      <div className="rv-skeleton order-1 h-[26rem] rounded-[1.75rem] border border-white/10 lg:order-2 lg:h-full" />
    </div>
  );
}

export default function Landing() {
  const isPreview = useMemo(
    () => new URLSearchParams(window.location.search).get('preview') === '1' && window.parent !== window,
    [],
  );
  const [state, setState] = useState<{ content: Content; ready: boolean }>(() => {
    const cached = isPreview ? null : readCachedContent();
    return { content: cached || BASE_CONTENT, ready: !!cached };
  });
  const { ready } = state;
  const content = useMemo(() => withOfficialLogo(state.content), [state.content]);
  const [now, setNow] = useState(() => spNow());
  const [playerInView, setPlayerInView] = useState(true);
  const playerRef = useRef<HTMLElement | null>(null);

  // Conteúdo publicado: carrega da nuvem e confere de tempos em tempos,
  // para que cada publicação do painel chegue a quem já está com a página aberta.
  useEffect(() => {
    let stopped = false;
    let lastJson = '';
    const load = async () => {
      try {
        const next = await fetchPublished();
        const json = JSON.stringify(next);
        if (stopped) return;
        if (json !== lastJson) {
          lastJson = json;
          setState({ content: next, ready: true });
        }
      } catch {
        // API indisponível: segue com a última versão conhecida; o sinal ao vivo continua funcionando.
        if (!stopped) setState((s) => (s.ready ? s : { ...s, ready: true }));
      }
    };

    if (isPreview) {
      const onMessage = (e: MessageEvent) => {
        if (e.origin !== window.location.origin || e.data?.type !== 'rv-preview-data') return;
        setState({ content: mergeContent(e.data.data), ready: true });
      };
      window.addEventListener('message', onMessage);
      window.parent.postMessage({ type: 'rv-preview-ready' }, window.location.origin);
      const fallback = window.setTimeout(() => setState((s) => (s.ready ? s : { ...s, ready: true })), 4000);
      return () => {
        stopped = true;
        window.clearTimeout(fallback);
        window.removeEventListener('message', onMessage);
      };
    }

    load();
    const every = window.setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, 30000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      window.clearInterval(every);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [isPreview]);

  useEffect(() => applyTheme(content.colors), [content.colors]);
  useEffect(() => applyFavicon(content.brand.favicon_url), [content.brand.favicon_url]);

  useEffect(() => {
    const t = window.setInterval(() => {
      const next = spNow();
      setNow((prev) => (prev.day === next.day && prev.min === next.min ? prev : next));
    }, 5000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    const el = playerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setPlayerInView(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ready]);

  const { brand } = content;

  return (
    <PlayerProvider content={content}>
      <Shortcuts />
      <div id="topo" className="rv-dark min-h-screen bg-deep text-white">
        <a href="#ao-vivo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-deep">
          Ir para o player
        </a>
        {isPreview && (
          <p className="bg-live px-4 py-1.5 text-center text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-white">
            Prévia · conteúdo ainda não publicado
          </p>
        )}
        <Header content={content} />

        <main>
          <section className="relative overflow-hidden pb-24 pt-5 sm:pt-7 lg:pb-28 lg:pt-8">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0">
              <div className="absolute -top-[28rem] left-1/2 size-[72rem] -translate-x-1/2 rounded-full bg-brand/30 blur-[150px]" />
              <div className="absolute -bottom-40 -left-40 size-[34rem] rounded-full bg-brand/15 blur-[120px]" />
              <Orbits className="absolute left-1/2 top-[-14rem] w-[110rem] max-w-none -translate-x-1/2 opacity-70" />
              <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-black/25" />
            </div>

            <div className={`${WRAP} relative`}>
              <div className="rv-rise flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
                <div className="min-w-0">
                  {brand.tagline && (
                    <p className="flex items-center gap-3 text-[0.68rem] font-semibold uppercase tracking-[0.3em] text-white/70 sm:text-[0.72rem]">
                      <span className="h-px w-8 shrink-0 bg-live" />
                      {brand.tagline}
                    </p>
                  )}
                  <h1 className="mt-3 font-display text-[clamp(1.9rem,3.5vw,3.3rem)] font-normal italic leading-[1.08] tracking-tight text-white">
                    <span className="sr-only">{brand.name} — </span>
                    {brand.slogan || brand.name}
                  </h1>
                </div>
                {brand.intro && <p className="max-w-sm shrink-0 text-[0.92rem] leading-snug text-white/65 sm:text-[0.98rem] sm:leading-relaxed lg:pb-1.5 lg:text-right">{brand.intro}</p>}
              </div>

              {ready ? (
                <div className="rv-stage mt-5 grid gap-5 sm:mt-6 lg:mt-7 lg:grid-cols-2 lg:gap-6">
                  <div className="rv-rise order-2 min-w-0 lg:order-1 lg:h-full lg:min-h-0" style={{ animationDelay: '0.12s' }}>
                    <Carousel content={content} now={now} />
                  </div>
                  <div className="rv-rise order-1 min-w-0 lg:order-2 lg:h-full lg:min-h-0" style={{ animationDelay: '0.22s' }}>
                    <PlayerCard ref={playerRef} content={content} now={now} />
                  </div>
                </div>
              ) : (
                <StageSkeleton />
              )}
            </div>
          </section>

          {ready && <ScheduleSection content={content} now={now} />}
          {ready && <ContactSection content={content} />}
        </main>

        <Footer content={content} />
        <MiniPlayer content={content} visible={ready && !playerInView} />
      </div>
    </PlayerProvider>
  );
}
