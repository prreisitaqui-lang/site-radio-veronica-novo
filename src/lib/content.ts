import type { Content } from './types';

export const WRAP = 'mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10 3xl:max-w-[1720px]';

export const DEFAULT_COLORS: Content['colors'] = {
  primary: '#2A6BFF',
  background: '#061233',
  accent: '#E5142B',
  surface: '#061233',
};

/** Logo oficial embutida no site: vale quando o painel não responde ou está sem logo. */
export const DEFAULT_LOGO = '/logo-radio-veronica.webp';

/** Nunca deixa o site sem a logo oficial. */
export function withOfficialLogo(content: Content): Content {
  return content.brand.logo_url ? content : { ...content, brand: { ...content.brand, logo_url: DEFAULT_LOGO } };
}

/**
 * Base de segurança: o site completo, igual ao conteúdo inicial publicado.
 * É o que aparece se a API do painel estiver indisponível, para que a rádio
 * continue no ar com a logo oficial, a programação e os contatos corretos.
 * Assim que o painel responde, vale sempre o conteúdo publicado na nuvem.
 */
export const BASE_CONTENT: Content = {
  brand: {
    name: 'Rádio Verônica',
    slogan: 'Clássicos e novidades com elegância...',
    tagline: 'Do Sul do Brasil para o MUNDO!',
    intro: 'Uma seleção musical exclusiva, do Sul do Brasil para o mundo.',
    site_url: 'https://radioveronica.com.br',
    logo_url: '',
    favicon_url: '',
  },
  colors: DEFAULT_COLORS,
  stream: { url: 'https://cast3.midiazdx.com.br:7412/stream', fallback_url: '', metadata_url: '', auto_cover: true },
  now_playing: { mode: 'auto', title: '', artist: '', cover_url: '' },
  carousel: { interval: 7, photos: [] },
  programs: [
    { id: 'first-class', name: 'VERÔNICA FIRST CLASS', days: [1, 2, 3, 4, 5], start: '08:00', end: '12:00' },
    { id: 'drive', name: 'VERÔNICA DRIVE', days: [1, 2, 3, 4, 5], start: '12:00', end: '18:00' },
    { id: 'private-collection', name: 'VERÔNICA PRIVATE COLLECTION', days: [1, 2, 3, 4, 5], start: '18:00', end: '00:00' },
    { id: 'saturday', name: 'VERÔNICA SATURDAY', days: [6], start: '08:00', end: '12:00' },
    { id: 'weekend', name: 'VERÔNICA WEEKEND', days: [6], start: '12:00', end: '18:00' },
    { id: 'dance-society', name: 'VERÔNICA DANCE SOCIETY', days: [6], start: '18:00', end: '21:00' },
    { id: 'night', name: 'VERÔNICA NIGHT', days: [6], start: '21:00', end: '00:00' },
  ],
  schedule: { empty_text: 'Seleção musical Rádio Verônica' },
  about: {
    label: 'A EMISSORA',
    title: 'Uma seleção musical exclusiva, de Itaqui para o mundo',
    text: 'Transmissão mundial pela internet, direto de Itaqui, no Rio Grande do Sul. A Rádio Verônica une clássicos consagrados e novidades selecionadas com curadoria refinada — uma experiência sonora enxuta, elegante e memorável, onde quer que você esteja.',
  },
  contact: {
    whatsapp_label: '(55) 99917-3051',
    whatsapp_url: 'https://wa.me/5555999173051',
    facebook_label: 'RadioVeronicaOnline',
    facebook_url: 'https://www.facebook.com/RadioVeronicaOnline',
    instagram_label: '@radioveroniica',
    instagram_url: 'https://www.instagram.com/radioveroniica',
  },
  footer: { note: 'Itaqui, Rio Grande do Sul, Brasil · Transmissão mundial', show_admin_link: true },
};

/** Preenche qualquer campo ausente para que a interface nunca quebre. */
export function mergeContent(raw: unknown): Content {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<Content>;
  const b = BASE_CONTENT;
  return {
    brand: { ...b.brand, ...(r.brand || {}) },
    colors: { ...b.colors, ...(r.colors || {}) },
    stream: { ...b.stream, ...(r.stream || {}) },
    now_playing: { ...b.now_playing, ...(r.now_playing || {}) },
    carousel: {
      interval: Math.min(10, Math.max(5, Number(r.carousel?.interval) || 7)),
      photos: Array.isArray(r.carousel?.photos) ? r.carousel!.photos : [],
    },
    programs: Array.isArray(r.programs) ? r.programs : [],
    schedule: { ...b.schedule, ...(r.schedule || {}) },
    about: { ...b.about, ...(r.about || {}) },
    contact: { ...b.contact, ...(r.contact || {}) },
    footer: { ...b.footer, ...(r.footer || {}) },
  };
}

const CACHE_KEY = 'rv:content:v1';

/** Cópia local apenas para abrir mais rápido; a fonte da verdade é sempre a nuvem. */
export function readCachedContent(): Content | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? mergeContent(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export async function fetchPublished(): Promise<Content> {
  const res = await fetch('/api/content', { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  const content = mergeContent(json.data);
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(content));
  } catch {
    /* armazenamento indisponível */
  }
  return content;
}

export function applyTheme(colors: Content['colors']) {
  const root = document.documentElement.style;
  root.setProperty('--color-brand', colors.primary);
  root.setProperty('--color-deep', colors.background);
  root.setProperty('--color-live', colors.accent);
  root.setProperty('--color-graphite', colors.surface);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors.background);
}

export function applyFavicon(url: string) {
  if (!url) return;
  document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((link) => {
    link.removeAttribute('type');
    link.href = url;
  });
}

export const stripDots = (s: string) => s.replace(/[.…\s]+$/u, '');

export function displayDomain(url: string) {
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch {
    return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  }
}
