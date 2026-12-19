import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Content, ServerMeta } from '../lib/types';
import { stripDots } from '../lib/content';

export type PlayerStatus = 'idle' | 'loading' | 'playing' | 'error';

export interface Track {
  title: string;
  artist: string;
  cover: string;
  /** true quando há uma música real (servidor ou cadastro manual); false no texto institucional. */
  isSong: boolean;
}

interface PlayerValue {
  status: PlayerStatus;
  active: boolean;
  toggle: () => void;
  volume: number;
  setVolume: (v: number) => void;
  muted: boolean;
  toggleMute: () => void;
  /** iOS só permite volume pelos botões do aparelho. */
  volumeLocked: boolean;
  track: Track;
}

const PlayerCtx = createContext<PlayerValue | null>(null);
const VOL_KEY = 'rv:volume';

function initialVolume() {
  try {
    const v = parseFloat(localStorage.getItem(VOL_KEY) || '');
    return v >= 0 && v <= 1 ? v : 0.85;
  } catch {
    return 0.85;
  }
}

export function PlayerProvider({ content, children }: { content: Content; children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const intent = useRef(false);
  const retries = useRef(0);
  const urlIndex = useRef(0);
  const timer = useRef(0);
  const lastSwitch = useRef(0);
  const urls = useRef<string[]>([]);

  const [status, setStatus] = useState<PlayerStatus>('idle');
  const [active, setActive] = useState(false);
  const [volume, setVolumeState] = useState(initialVolume);
  const [muted, setMuted] = useState(false);
  const [volumeLocked, setVolumeLocked] = useState(false);
  const [meta, setMeta] = useState<ServerMeta | null>(null);

  const streamUrl = content.stream.url;
  const fallbackUrl = content.stream.fallback_url;

  const halt = useCallback((next: PlayerStatus = 'idle') => {
    intent.current = false;
    window.clearTimeout(timer.current);
    const a = audioRef.current;
    if (a) {
      a.pause();
      // Solta a conexão: ao voltar, o ouvinte recebe o sinal ao vivo, não um trecho antigo em buffer.
      a.removeAttribute('src');
      a.load();
    }
    setActive(false);
    setStatus(next);
  }, []);

  const connect = useCallback(() => {
    const a = audioRef.current;
    if (!a || !intent.current) return;
    const list = urls.current;
    if (!list.length) {
      halt('error');
      return;
    }
    lastSwitch.current = Date.now();
    a.src = list[urlIndex.current % list.length];
    const attempt = a.play();
    if (attempt) {
      attempt.catch((err: DOMException) => {
        if (err?.name === 'NotAllowedError') halt('idle');
      });
    }
  }, [halt]);

  const reconnect = useCallback(() => {
    if (!intent.current) return;
    window.clearTimeout(timer.current);
    retries.current += 1;
    if (retries.current > 8) {
      halt('error');
      return;
    }
    setStatus('loading');
    if (urls.current.length > 1) urlIndex.current += 1;
    timer.current = window.setTimeout(connect, Math.min(700 * retries.current, 5000));
  }, [connect, halt]);

  // Elemento de áudio único, criado uma vez. Nada toca antes do clique do ouvinte.
  useEffect(() => {
    const a = new Audio();
    a.preload = 'none';
    a.volume = 0.5;
    setVolumeLocked(a.volume !== 0.5);
    a.volume = initialVolume();
    audioRef.current = a;

    const onPlaying = () => {
      retries.current = 0;
      setStatus('playing');
    };
    const onWaiting = () => {
      if (intent.current) setStatus('loading');
    };
    const onFail = () => {
      if (intent.current) reconnect();
    };
    const onPause = () => {
      // Pausa vinda do sistema (ligação, fone desconectado, controles da tela de bloqueio).
      if (intent.current && Date.now() - lastSwitch.current > 1500) halt('idle');
    };

    a.addEventListener('playing', onPlaying);
    a.addEventListener('waiting', onWaiting);
    a.addEventListener('error', onFail);
    a.addEventListener('ended', onFail);
    a.addEventListener('pause', onPause);
    return () => {
      intent.current = false;
      window.clearTimeout(timer.current);
      a.removeEventListener('playing', onPlaying);
      a.removeEventListener('waiting', onWaiting);
      a.removeEventListener('error', onFail);
      a.removeEventListener('ended', onFail);
      a.removeEventListener('pause', onPause);
      a.pause();
      a.removeAttribute('src');
      a.load();
      audioRef.current = null;
    };
  }, [halt, reconnect]);

  // Se o endereço do streaming for trocado no painel, quem está ouvindo é reconectado.
  useEffect(() => {
    urls.current = [streamUrl, fallbackUrl].filter(Boolean);
    if (intent.current) {
      urlIndex.current = 0;
      retries.current = 0;
      connect();
    }
  }, [streamUrl, fallbackUrl, connect]);

  // Sinal travado em "conectando" por muito tempo: tenta de novo.
  useEffect(() => {
    if (!active || status !== 'loading') return;
    const t = window.setTimeout(reconnect, 20000);
    return () => window.clearTimeout(t);
  }, [active, status, reconnect]);

  const toggle = useCallback(() => {
    if (intent.current) {
      halt('idle');
      return;
    }
    intent.current = true;
    retries.current = 0;
    urlIndex.current = 0;
    setActive(true);
    setStatus('loading');
    connect();
  }, [connect, halt]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
    try {
      localStorage.setItem(VOL_KEY, String(volume));
    } catch {
      /* preferência não salva */
    }
  }, [volume]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = muted;
  }, [muted]);

  const setVolume = useCallback((v: number) => {
    const next = Math.min(1, Math.max(0, v));
    setVolumeState(next);
    if (next > 0) setMuted(false);
  }, []);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);

  // Metadados do servidor de streaming, atualizados sozinhos.
  useEffect(() => {
    let stopped = false;
    let t = 0;
    const tick = async () => {
      if (document.visibilityState === 'visible' || intent.current) {
        try {
          const res = await fetch('/api/now-playing');
          if (res.ok && !stopped) {
            const next = (await res.json()) as ServerMeta;
            setMeta((prev) =>
              prev && prev.title === next.title && prev.artist === next.artist && prev.cover === next.cover ? prev : next,
            );
          }
        } catch {
          /* mantém o último dado conhecido */
        }
      }
      if (!stopped) t = window.setTimeout(tick, 15000);
    };
    tick();
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        window.clearTimeout(t);
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      window.clearTimeout(t);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [streamUrl]);

  const np = content.now_playing;
  const brandName = content.brand.name;
  const slogan = content.brand.slogan;

  const track = useMemo<Track>(() => {
    // Sem metadados, nunca inventa música: usa o texto institucional ou o cadastro manual.
    const manual: Track = np.title
      ? { title: np.title, artist: np.artist, cover: np.cover_url, isSong: true }
      : { title: brandName, artist: stripDots(slogan), cover: np.cover_url, isSong: false };
    if (np.mode === 'manual') return manual;
    if (meta?.title) return { title: meta.title, artist: meta.artist, cover: meta.cover || np.cover_url, isSong: true };
    return manual;
  }, [np.mode, np.title, np.artist, np.cover_url, brandName, slogan, meta]);

  // Controles na tela de bloqueio, fones e Smart TVs.
  useEffect(() => {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    const art = track.cover || content.brand.logo_url;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: track.title,
      artist: track.artist || brandName,
      album: brandName,
      artwork: art ? [{ src: art, sizes: '512x512' }] : [],
    });
  }, [track, brandName, content.brand.logo_url]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const set = (action: MediaSessionAction, handler: (() => void) | null) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        /* ação não suportada */
      }
    };
    set('play', () => {
      if (!intent.current) toggle();
    });
    set('pause', () => halt('idle'));
    set('stop', () => halt('idle'));
    return () => {
      set('play', null);
      set('pause', null);
      set('stop', null);
    };
  }, [toggle, halt]);

  useEffect(() => {
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = active ? 'playing' : 'paused';
  }, [active]);

  // Título da aba mostra a música enquanto toca.
  useEffect(() => {
    const original = document.title;
    if (status === 'playing' && track.isSong) {
      document.title = `♪ ${track.title}${track.artist ? ` · ${track.artist}` : ''} | ${brandName}`;
    }
    return () => {
      document.title = original;
    };
  }, [status, track, brandName]);

  const value = useMemo<PlayerValue>(
    () => ({ status, active, toggle, volume, setVolume, muted, toggleMute, volumeLocked, track }),
    [status, active, toggle, volume, setVolume, muted, toggleMute, volumeLocked, track],
  );

  return <PlayerCtx.Provider value={value}>{children}</PlayerCtx.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerCtx);
  if (!ctx) throw new Error('usePlayer precisa estar dentro de PlayerProvider');
  return ctx;
}
