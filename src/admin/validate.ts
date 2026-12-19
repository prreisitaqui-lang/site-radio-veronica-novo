import type { Content } from '../lib/types';

export type Errors = Record<string, string>;
export type SectionId = 'carousel' | 'identity' | 'player' | 'programs' | 'contact' | 'account';

function isUrl(v: string) {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

const URL_MSG = 'Endereço inválido. Use o formato completo, começando com https://';

export function validate(d: Content): Errors {
  const e: Errors = {};
  const optionalUrl = (key: string, value: string) => {
    if (value.trim() && !isUrl(value.trim())) e[key] = URL_MSG;
  };

  if (!d.brand.name.trim()) e['brand.name'] = 'Informe o nome da rádio.';
  optionalUrl('brand.site_url', d.brand.site_url);

  (Object.keys(d.colors) as (keyof Content['colors'])[]).forEach((k) => {
    if (!/^#[0-9a-f]{6}$/i.test(d.colors[k])) e[`colors.${k}`] = 'Use o formato #RRGGBB, por exemplo #061233.';
  });

  const stream = d.stream.url.trim();
  if (!stream) e['stream.url'] = 'Informe o endereço do streaming. Sem ele o player não toca.';
  else if (!isUrl(stream)) e['stream.url'] = URL_MSG;
  else if (stream.startsWith('http://')) e['stream.url'] = 'Use um endereço https://. Navegadores bloqueiam áudio http:// em sites seguros.';
  optionalUrl('stream.fallback_url', d.stream.fallback_url);
  if (!e['stream.fallback_url'] && d.stream.fallback_url.trim().startsWith('http://')) {
    e['stream.fallback_url'] = 'Use um endereço https://.';
  }
  optionalUrl('stream.metadata_url', d.stream.metadata_url);

  d.programs.forEach((p) => {
    if (!p.name.trim()) e[`programs.${p.id}.name`] = 'Dê um nome ao programa.';
    if (!p.days.length) e[`programs.${p.id}.days`] = 'Escolha pelo menos um dia.';
    if (p.start === p.end) e[`programs.${p.id}.time`] = 'Início e fim não podem ser iguais.';
  });

  optionalUrl('contact.whatsapp_url', d.contact.whatsapp_url);
  optionalUrl('contact.facebook_url', d.contact.facebook_url);
  optionalUrl('contact.instagram_url', d.contact.instagram_url);
  return e;
}

export function sectionOf(key: string): SectionId {
  if (key.startsWith('brand.') || key.startsWith('colors.')) return 'identity';
  if (key.startsWith('stream.') || key.startsWith('now_playing.')) return 'player';
  if (key.startsWith('programs.')) return 'programs';
  if (key.startsWith('contact.') || key.startsWith('footer.')) return 'contact';
  return 'carousel';
}

export const uid = () => Math.random().toString(36).slice(2, 10);
