import { useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { Content } from '../lib/types';
import { DEFAULT_COLORS, DEFAULT_LOGO } from '../lib/content';
import { prepareFavicon, prepareImage } from '../lib/image';
import { uploadImage } from '../lib/adminApi';
import { Btn, Card, Field, FileButton, TextField, TextInput, Toggle, inputCls, type Notify } from './ui';
import { uid, type Errors } from './validate';

export interface SectionProps {
  draft: Content;
  update: (fn: (d: Content) => void) => void;
  errors: Errors;
  notify: Notify;
}

const MAX_PHOTOS = 10;
const INTERVALS = [5, 6, 7, 8, 9, 10];
const message = (err: unknown) => (err instanceof Error ? err.message : 'Falha inesperada.');

export function CarouselSection({ draft, update, notify }: SectionProps) {
  const photos = draft.carousel.photos;
  const [progress, setProgress] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const remaining = MAX_PHOTOS - photos.length;
  const activeCount = photos.filter((p) => p.active).length;

  const onFiles = async (files: File[]) => {
    const list = files.slice(0, remaining);
    const failures: string[] = [];
    let done = 0;
    for (const file of list) {
      setProgress(`Enviando ${done + failures.length + 1} de ${list.length}…`);
      try {
        const image = await prepareImage(file, { max: 1920 });
        const url = await uploadImage(image, 'photos');
        const id = uid();
        update((d) => {
          if (d.carousel.photos.length < MAX_PHOTOS && !d.carousel.photos.some((p) => p.id === id)) {
            d.carousel.photos.push({ id, url, caption: '', active: true, width: image.width, height: image.height });
          }
        });
        done += 1;
      } catch (err) {
        failures.push(`${file.name}: ${message(err)}`);
      }
    }
    setProgress('');
    if (failures.length) notify('error', `Não foi possível enviar ${failures.length} arquivo(s). ${failures[0]}`);
    else if (files.length > list.length) notify('error', `Limite de ${MAX_PHOTOS} fotos: ${files.length - list.length} arquivo(s) ficaram de fora.`);
    else notify('success', `${done} foto(s) adicionada(s). Publique para aparecer no site.`);
  };

  const move = (index: number, delta: number) =>
    update((d) => {
      const list = d.carousel.photos;
      const target = index + delta;
      if (target < 0 || target >= list.length) return;
      [list[index], list[target]] = [list[target], list[index]];
    });

  return (
    <>
      <Card title="Tempo de cada slide" description="Quantos segundos cada imagem fica na tela antes de passar para a próxima.">
        <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Intervalo do carrossel em segundos">
          {INTERVALS.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={draft.carousel.interval === s}
              onClick={() => update((d) => void (d.carousel.interval = s))}
              className={`h-11 min-w-14 rounded-xl border px-4 text-[0.95rem] font-semibold tabular-nums transition-colors ${
                draft.carousel.interval === s ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white text-ink hover:border-ink/40'
              }`}
            >
              {s}s
            </button>
          ))}
        </div>
      </Card>

      <Card
        title={`Fotos e banners (${photos.length}/${MAX_PHOTOS})`}
        description="O carrossel sempre começa com a logo oficial e o programa que está no ar; depois vêm as suas fotos ativas, nesta ordem. As proporções originais são preservadas."
        aside={
          <FileButton multiple onFiles={onFiles} busy={!!progress} disabled={remaining <= 0}>
            {!progress && <ImagePlus className="size-4" aria-hidden="true" />}
            {progress || 'Enviar fotos'}
          </FileButton>
        }
      >
        {remaining <= 0 && <p className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Limite de {MAX_PHOTOS} fotos atingido. Exclua uma foto para enviar outra.</p>}

        {photos.length === 0 ? (
          <div className="rounded-xl border border-dashed border-ink/20 px-5 py-10 text-center">
            <p className="font-medium text-ink">Nenhuma foto cadastrada</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-ink/55">
              Por enquanto o carrossel alterna apenas entre a logo e a programação. Envie fotos do computador ou direto do celular.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {photos.map((photo, i) => (
              <li key={photo.id} className={`rounded-xl border p-3 sm:p-4 ${photo.active ? 'border-ink/10' : 'border-ink/10 bg-ink/[0.03]'}`}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="flex items-center gap-3">
                    <span className="w-5 text-center text-sm font-semibold tabular-nums text-ink/40">{i + 1}</span>
                    <img src={photo.url} alt={photo.caption || `Foto ${i + 1}`} loading="lazy" className={`h-24 w-36 rounded-lg bg-deep object-contain ${photo.active ? '' : 'opacity-50'}`} />
                  </div>
                  <div className="min-w-0 flex-1 space-y-3">
                    <Field label="Legenda (opcional)">
                      {(f) => (
                        <TextInput
                          id={f.id}
                          value={photo.caption}
                          maxLength={160}
                          placeholder="Ex.: Estúdio da Rádio Verônica"
                          onChange={(e) => update((d) => void (d.carousel.photos[i].caption = e.target.value))}
                        />
                      )}
                    </Field>
                    <Toggle
                      checked={photo.active}
                      onChange={(v) => update((d) => void (d.carousel.photos[i].active = v))}
                      label={photo.active ? 'Ativa no carrossel' : 'Oculta do carrossel'}
                    />
                  </div>
                  <div className="flex items-center gap-1.5 sm:flex-col">
                    <Btn size="sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Mover foto ${i + 1} para cima`}>
                      <ArrowUp className="size-4" aria-hidden="true" />
                    </Btn>
                    <Btn size="sm" onClick={() => move(i, 1)} disabled={i === photos.length - 1} aria-label={`Mover foto ${i + 1} para baixo`}>
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </Btn>
                    {confirmId === photo.id ? (
                      <span className="flex items-center gap-1.5 sm:flex-col">
                        <Btn
                          size="sm"
                          variant="danger"
                          onClick={() => {
                            update((d) => void (d.carousel.photos = d.carousel.photos.filter((p) => p.id !== photo.id)));
                            setConfirmId(null);
                          }}
                        >
                          Excluir
                        </Btn>
                        <Btn size="sm" variant="ghost" onClick={() => setConfirmId(null)}>Cancelar</Btn>
                      </span>
                    ) : (
                      <Btn size="sm" variant="danger" onClick={() => setConfirmId(photo.id)} aria-label={`Excluir foto ${i + 1}`}>
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Btn>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        {photos.length > 0 && (
          <p className="mt-4 text-sm text-ink/55">
            {activeCount} de {photos.length} foto(s) ativa(s). O carrossel terá {activeCount + 2} slides.
          </p>
        )}
      </Card>
    </>
  );
}

const COLOR_FIELDS: { key: keyof Content['colors']; label: string; hint: string }[] = [
  { key: 'background', label: 'Azul profundo', hint: 'Fundo principal do site.' },
  { key: 'primary', label: 'Azul de destaque', hint: 'Brilhos e realces.' },
  { key: 'accent', label: 'Vermelho AO VIVO', hint: 'Indicador ao vivo e detalhes.' },
  { key: 'surface', label: 'Azul escuro da base', hint: 'Fundo do contato e do rodapé.' },
];

function ColorField({ label, hint, value, error, onChange }: { label: string; hint: string; value: string; error?: string; onChange: (v: string) => void }) {
  const valid = /^#[0-9a-f]{6}$/i.test(value);
  return (
    <Field label={label} hint={hint} error={error}>
      {(f) => (
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={valid ? value : '#000000'}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            aria-label={`Escolher cor: ${label}`}
            className="h-11 w-14 shrink-0 cursor-pointer rounded-xl border border-ink/15 bg-white p-1"
          />
          <TextInput
            id={f.id}
            invalid={f.invalid}
            describedBy={f.describedBy}
            value={value}
            maxLength={7}
            spellCheck={false}
            autoCapitalize="characters"
            className="font-mono uppercase"
            onChange={(e) => {
              let v = e.target.value.trim();
              if (v && !v.startsWith('#')) v = `#${v}`;
              if (/^#?[0-9a-fA-F]{0,6}$/.test(v)) onChange(v.toUpperCase());
            }}
          />
        </div>
      )}
    </Field>
  );
}

export function IdentitySection({ draft, update, errors, notify }: SectionProps) {
  const [uploading, setUploading] = useState(false);
  const { brand, colors } = draft;

  const onLogo = async ([file]: File[]) => {
    setUploading(true);
    try {
      const [logo, icon] = await Promise.all([prepareImage(file, { max: 1400, alpha: true }), prepareFavicon(file)]);
      const [logoUrl, iconUrl] = await Promise.all([uploadImage(logo, 'brand'), uploadImage(icon, 'brand')]);
      update((d) => {
        d.brand.logo_url = logoUrl;
        d.brand.favicon_url = iconUrl;
      });
      notify('success', 'Logo enviada. Publique para atualizar o site.');
    } catch (err) {
      notify('error', `Não foi possível enviar a logo. ${message(err)}`);
    } finally {
      setUploading(false);
    }
  };

  const set = (key: keyof Content['brand']) => (value: string) => update((d) => void (d.brand[key] = value));
  const safe = (k: keyof Content['colors']) => (/^#[0-9a-f]{6}$/i.test(colors[k]) ? colors[k] : DEFAULT_COLORS[k]);

  return (
    <>
      <Card
        title="Logo oficial"
        description="Aparece no topo, no carrossel, no player e no rodapé, e vira o ícone do site. Prefira PNG, WebP ou SVG com fundo transparente. Sem envio, o site usa a logo oficial padrão."
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="grid h-40 w-full place-items-center rounded-xl bg-deep p-5 sm:w-72">
            {brand.logo_url ? (
              <img src={brand.logo_url} alt="Logo atual" className="max-h-full max-w-full object-contain" />
            ) : (
              <img src={DEFAULT_LOGO} alt="Logo oficial padrão" className="max-h-full max-w-full object-contain" />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <FileButton onFiles={onLogo} busy={uploading} accept="image/png,image/webp,image/svg+xml,image/jpeg">
              {!uploading && <Upload className="size-4" aria-hidden="true" />}
              {uploading ? 'Enviando…' : brand.logo_url ? 'Trocar logo' : 'Enviar logo'}
            </FileButton>
            {brand.logo_url && (
              <Btn
                variant="danger"
                onClick={() =>
                  update((d) => {
                    d.brand.logo_url = '';
                    d.brand.favicon_url = '';
                  })
                }
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Remover
              </Btn>
            )}
          </div>
        </div>
      </Card>

      <Card title="Textos institucionais">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Nome da rádio" value={brand.name} onChange={set('name')} error={errors['brand.name']} maxLength={60} />
          <TextField label="Site oficial" value={brand.site_url} onChange={set('site_url')} error={errors['brand.site_url']} type="url" inputMode="url" placeholder="https://" hint="Fica visível e clicável no topo do site." />
          <TextField label="Slogan" value={brand.slogan} onChange={set('slogan')} maxLength={140} />
          <TextField label="Frase institucional" value={brand.tagline} onChange={set('tagline')} maxLength={140} />
          <div className="sm:col-span-2">
            <Field label="Texto de apresentação (opcional)" hint="Uma ou duas frases ao lado do slogan.">
              {(f) => (
                <textarea
                  id={f.id}
                  aria-describedby={f.describedBy}
                  value={brand.intro}
                  maxLength={320}
                  rows={2}
                  onChange={(e) => set('intro')(e.target.value)}
                  className={`${inputCls} h-auto min-h-20 resize-y border-ink/15 py-2.5 leading-relaxed focus:border-brand focus:ring-brand/15`}
                />
              )}
            </Field>
          </div>
        </div>
      </Card>

      <Card title="A emissora" description="Texto exibido abaixo da programação, solto na página. Deixe título e texto em branco para ocultar.">
        <div className="grid gap-4">
          <TextField label="Chamada" value={draft.about.label} onChange={(v) => update((d) => void (d.about.label = v))} maxLength={60} />
          <TextField label="Título" value={draft.about.title} onChange={(v) => update((d) => void (d.about.title = v))} maxLength={160} />
          <Field label="Texto">
            {(f) => (
              <textarea
                id={f.id}
                value={draft.about.text}
                maxLength={900}
                rows={4}
                onChange={(e) => update((d) => void (d.about.text = e.target.value))}
                className={`${inputCls} h-auto min-h-28 resize-y border-ink/15 py-2.5 leading-relaxed focus:border-brand focus:ring-brand/15`}
              />
            )}
          </Field>
        </div>
      </Card>

      <Card
        title="Cores"
        description="Toque no quadrado para escolher ou digite o código da cor."
        aside={
          <Btn size="sm" onClick={() => update((d) => void (d.colors = { ...DEFAULT_COLORS }))}>
            <RotateCcw className="size-4" aria-hidden="true" />
            Restaurar padrão
          </Btn>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {COLOR_FIELDS.map((c) => (
            <ColorField key={c.key} label={c.label} hint={c.hint} value={colors[c.key]} error={errors[`colors.${c.key}`]} onChange={(v) => update((d) => void (d.colors[c.key] = v))} />
          ))}
        </div>
        <div className="mt-5 overflow-hidden rounded-xl" aria-hidden="true">
          <div className="flex items-center justify-between gap-3 p-5" style={{ background: `radial-gradient(120% 160% at 50% -40%, ${safe('primary')}, ${safe('background')} 60%)` }}>
            <span className="font-display text-xl italic text-white">{brand.slogan || brand.name}</span>
            <span className="rounded-full px-3 py-1.5 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-white" style={{ background: safe('accent') }}>
              Ao vivo
            </span>
          </div>
          <div className="px-5 py-3 text-xs text-white/70" style={{ background: safe('surface') }}>
            Contato e rodapé
          </div>
        </div>
      </Card>
    </>
  );
}
