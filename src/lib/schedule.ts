import type { Program } from './types';

export interface SpNow {
  day: number;
  min: number;
  label: string;
}

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const fmt = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Sao_Paulo',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** Dia da semana e horário atuais no fuso America/Sao_Paulo, onde quer que o ouvinte esteja. */
export function spNow(date = new Date()): SpNow {
  const parts = fmt.formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
  const hour = Number(get('hour')) % 24;
  const minute = Number(get('minute'));
  const day = Math.max(0, WEEK.indexOf(get('weekday')));
  return { day, min: hour * 60 + minute, label: `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}` };
}

export const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

/** Intervalo em minutos; fim menor ou igual ao início significa que termina no dia seguinte. */
function span(p: Program): [number, number] {
  const s = toMin(p.start);
  let e = toMin(p.end);
  if (e <= s) e += 1440;
  return [s, e];
}

/** Fração decorrida (0–1) se o programa está no ar agora; caso contrário, null. */
export function onAirProgress(p: Program, now: SpNow): number | null {
  const [s, e] = span(p);
  if (p.days.includes(now.day) && now.min >= s && now.min < e) return (now.min - s) / (e - s);
  const prev = (now.day + 6) % 7;
  if (e > 1440 && p.days.includes(prev) && now.min < e - 1440) return (now.min + 1440 - s) / (e - s);
  return null;
}

export const isOnAir = (p: Program, now: SpNow) => onAirProgress(p, now) !== null;

export function currentProgram(programs: Program[], now: SpNow): Program | null {
  return programs.find((p) => isOnAir(p, now)) || null;
}

export const DAY_NAMES = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
export const DAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const DAY_BARE = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
/** Semana começando na segunda-feira. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function nextProgram(programs: Program[], now: SpNow): { program: Program; when: string; dayLabel: string } | null {
  let best: { program: Program; at: number; offset: number } | null = null;
  for (let offset = 0; offset <= 7; offset++) {
    const day = (now.day + offset) % 7;
    for (const p of programs) {
      if (!p.days.includes(day)) continue;
      const at = offset * 1440 + toMin(p.start);
      if (at > now.min && (!best || at < best.at)) best = { program: p, at, offset };
    }
    if (best) break;
  }
  if (!best) return null;
  const day = (now.day + best.offset) % 7;
  const prefix = best.offset === 0 ? 'hoje' : best.offset === 1 ? 'amanhã' : DAY_BARE[day];
  // dayLabel fica vazio quando o próximo programa é ainda hoje.
  return { program: best.program, when: `${prefix} às ${best.program.start}`, dayLabel: best.offset === 0 ? '' : prefix };
}

export function daysLabel(days: number[]): string {
  const sorted = [...new Set(days)].sort((a, b) => WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b));
  if (!sorted.length) return 'Sem dias definidos';
  if (sorted.length === 7) return 'Todos os dias';
  if (sorted.length === 1) return DAY_NAMES[sorted[0]];
  const idx = sorted.map((d) => WEEK_ORDER.indexOf(d));
  const consecutive = idx.every((v, i) => i === 0 || v === idx[i - 1] + 1);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (consecutive && sorted.length >= 3) return `${cap(DAY_BARE[sorted[0]])} a ${DAY_BARE[sorted[sorted.length - 1]]}`;
  if (sorted.length === 2) return `${cap(DAY_BARE[sorted[0]])} e ${DAY_BARE[sorted[1]]}`;
  return sorted.map((d) => DAY_SHORT[d]).join(', ');
}

export interface ProgramGroup {
  key: string;
  label: string;
  days: number[];
  programs: Program[];
}

/** Agrupa programas que compartilham os mesmos dias (ex.: segunda a sexta). */
export function groupPrograms(programs: Program[]): ProgramGroup[] {
  const map = new Map<string, ProgramGroup>();
  for (const p of programs) {
    const days = [...new Set(p.days)].sort((a, b) => WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b));
    const key = days.join('-');
    if (!map.has(key)) map.set(key, { key, label: daysLabel(days), days, programs: [] });
    map.get(key)!.programs.push(p);
  }
  const groups = [...map.values()];
  groups.forEach((g) => g.programs.sort((a, b) => toMin(a.start) - toMin(b.start)));
  return groups.sort(
    (a, b) => WEEK_ORDER.indexOf(a.days[0]) - WEEK_ORDER.indexOf(b.days[0]) || b.days.length - a.days.length,
  );
}
