import { useState, type FormEvent } from 'react';
import { Activity, ImagePlus, KeyRound, Link2, LogOut, Plus, Trash2 } from 'lucide-react';
import type { Content, Program, ServerMeta } from '../lib/types';
import { changePassword } from '../lib/session';
import { stripDots } from '../lib/content';
import { DAY_SHORT, WEEK_ORDER, isOnAir, spNow } from '../lib/schedule';
import { prepareImage } from '../lib/image';
import { testMetadata, uploadImage } from '../lib/adminApi';
import { Btn, Card, Field, FileButton, TextField, TextInput, Toggle, type Notify } from './ui';
import { uid } from './validate';
import type { SectionProps } from './SectionsMedia';

const message = (err: unknown) => (err instanceof Error ? err.message : 'Falha inesperada.');

export function PlayerSection({ draft, update, errors, notify }: SectionProps) {
  const { stream, now_playing: np, brand } = draft;
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<ServerMeta | null>(null);
  const [uploading, setUploading] = useState(false);
  const fallbackText = `${brand.name} – ${stripDots(brand.slogan)}`;

  const setStream = (key: 'url' | 'fallback_url' | 'metadata_url') => (value: string) => {
    setResult(null);
    update((d) => void (d.stream[key] = value));
  };

  const runTest = async () => {
    setTesting(true);
    setResult(null);
    try {
      setResult(await testMetadata(stream));
    } catch (err) {
      notify('error', `Teste não concluído. ${message(err)}`);
    } finally {
      setTesting(false);
    }
  };

  const onCover = async ([file]: File[]) => {
    setUploading(true);
    try {
      const url = await uploadImage(await prepareImage(file, { max: 800 }), 'covers');
      update((d) => void (d.now_playing.cover_url = url));
    } catch (err) {
      notify('error', `Não foi possível enviar a capa. ${message(err)}`);
    } finally {
      setUploading(false);
    }
  };

  const canTest = !errors['stream.url'] && !errors['stream.metadata_url'];

  return (
    <>
      <Card title="Endereços do streaming" description="De onde vem o áudio ao vivo e as informações da música.">
        <div className="grid gap-4">
          <TextField label="URL do streaming (áudio ao vivo)" value={stream.url} onChange={setStream('url')} error={errors['stream.url']} type="url" inputMode="url" placeholder="https://servidor:porta/stream" />
          <TextField
            label="URL reserva (opcional)"
            value={stream.fallback_url}
            onChange={setStream('fallback_url')}
            error={errors['stream.fallback_url']}
            type="url"
            inputMode="url"
            placeholder="https://"
            hint="Usada automaticamente se o endereço principal falhar."
          />
          <TextField
            label="URL de metadados (opcional)"
            value={stream.metadata_url}
            onChange={setStream('metadata_url')}
            error={errors['stream.metadata_url']}
            type="url"
            inputMode="url"
            placeholder="https://"
            hint="Em branco, o site descobre sozinho no servidor do streaming (Shoutcast ou Icecast)."
          />
          <Toggle
            checked={stream.auto_cover}
            onChange={(v) => update((d) => void (d.stream.auto_cover = v))}
            label="Buscar a capa do álbum automaticamente"
            description="Quando o servidor informa artista e música mas não envia capa, o site procura a capa correspondente."
          />
        </div>

        <div className="mt-6 border-t border-ink/10 pt-5">
          <div className="flex flex-wrap items-center gap-3">
            <Btn onClick={runTest} busy={testing} disabled={!canTest}>
              {!testing && <Activity className="size-4" aria-hidden="true" />}
              Testar metadados agora
            </Btn>
            {!errors['stream.url'] && (
              <audio key={stream.url} controls preload="none" src={stream.url} className="h-11 max-w-full" aria-label="Ouvir o endereço de streaming informado" />
            )}
          </div>
          {result && (
            <div className="mt-4 flex items-center gap-4 rounded-xl bg-ink/[0.04] p-4" role="status">
              {result.title ? (
                <>
                  {result.cover && <img src={result.cover} alt="" className="size-14 shrink-0 rounded-lg object-cover" />}
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold text-emerald-700">O servidor está enviando a música</p>
                    <p className="truncate text-ink">{result.artist ? `${result.artist} – ${result.title}` : result.title}</p>
                    {!result.cover && <p className="text-ink/55">Sem capa para esta faixa; o site usa a capa padrão.</p>}
                  </div>
                </>
              ) : (
                <p className="text-sm text-ink/75">
                  O servidor não informou nenhuma música neste momento. O site exibirá “{np.title || fallbackText}”.
                </p>
              )}
            </div>
          )}
        </div>
      </Card>

      <Card title="O que aparece no player" description="Música, artista e capa exibidos ao lado do botão de tocar.">
        <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Origem das informações">
          {(
            [
              { id: 'auto', title: 'Automático', text: 'Música e artista vêm do servidor e mudam sozinhos.' },
              { id: 'manual', title: 'Manual', text: 'Mostra sempre os dados preenchidos abaixo.' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={np.mode === opt.id}
              onClick={() => update((d) => void (d.now_playing.mode = opt.id))}
              className={`rounded-xl border p-4 text-left transition-colors ${np.mode === opt.id ? 'border-brand bg-brand/5 ring-2 ring-brand/20' : 'border-ink/15 hover:border-ink/40'}`}
            >
              <span className="block font-semibold text-ink">{opt.title}</span>
              <span className="mt-0.5 block text-sm leading-snug text-ink/60">{opt.text}</span>
            </button>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-5 sm:flex-row">
          <div className="shrink-0">
            <p className="mb-1.5 text-sm font-medium text-ink/80">Capa padrão</p>
            <div className="grid size-32 place-items-center overflow-hidden rounded-xl bg-deep">
              {np.cover_url ? <img src={np.cover_url} alt="Capa padrão atual" className="size-full object-cover" /> : <span className="px-3 text-center text-xs leading-snug text-white/60">Sem capa: usa a logo</span>}
            </div>
            <div className="mt-2 flex gap-2">
              <FileButton onFiles={onCover} busy={uploading} variant="secondary">
                {!uploading && <ImagePlus className="size-4" aria-hidden="true" />}
                {np.cover_url ? 'Trocar' : 'Enviar'}
              </FileButton>
              {np.cover_url && (
                <Btn variant="danger" onClick={() => update((d) => void (d.now_playing.cover_url = ''))} aria-label="Remover capa padrão">
                  <Trash2 className="size-4" aria-hidden="true" />
                </Btn>
              )}
            </div>
          </div>
          <div className="grid min-w-0 flex-1 content-start gap-4">
            <TextField label="Música" value={np.title} onChange={(v) => update((d) => void (d.now_playing.title = v))} maxLength={140} placeholder={brand.name} />
            <TextField label="Artista" value={np.artist} onChange={(v) => update((d) => void (d.now_playing.artist = v))} maxLength={140} placeholder={stripDots(brand.slogan)} />
            <p className="text-sm leading-relaxed text-ink/55">
              {np.mode === 'auto'
                ? 'No modo automático, estes dados só aparecem quando o servidor não envia informações.'
                : 'No modo manual, estes dados ficam fixos até você alterar.'}{' '}
              Em branco, o player mostra “{fallbackText}”. Nenhuma música é inventada.
            </p>
          </div>
        </div>
      </Card>
    </>
  );
}

const PRESETS: { label: string; days: number[] }[] = [
  { label: 'Seg a sex', days: [1, 2, 3, 4, 5] },
  { label: 'Fim de semana', days: [0, 6] },
  { label: 'Todos', days: [0, 1, 2, 3, 4, 5, 6] },
];

function ProgramRow({ program, index, update, errors }: { program: Program; index: number; update: SectionProps['update']; errors: SectionProps['errors'] }) {
  const [confirm, setConfirm] = useState(false);
  const live = isOnAir(program, spNow());
  const edit = (fn: (p: Program) => void) => update((d) => fn(d.programs[index]));
  const dayError = errors[`programs.${program.id}.days`];
  const timeError = errors[`programs.${program.id}.time`];

  return (
    <li className="rounded-xl border border-ink/10 p-4">
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
        <Field label="Nome do programa" error={errors[`programs.${program.id}.name`]}>
          {(f) => (
            <TextInput id={f.id} invalid={f.invalid} describedBy={f.describedBy} value={program.name} maxLength={80} placeholder="Ex.: VERÔNICA FIRST CLASS" onChange={(e) => edit((p) => void (p.name = e.target.value))} />
          )}
        </Field>
        <div>
          <div className="flex gap-3">
            <Field label="Início">
              {(f) => <TextInput id={f.id} type="time" invalid={!!timeError} value={program.start} className="w-32 tabular-nums" onChange={(e) => edit((p) => void (p.start = e.target.value || '00:00'))} />}
            </Field>
            <Field label="Fim">
              {(f) => <TextInput id={f.id} type="time" invalid={!!timeError} value={program.end} className="w-32 tabular-nums" onChange={(e) => edit((p) => void (p.end = e.target.value || '00:00'))} />}
            </Field>
          </div>
          {timeError && <p role="alert" className="mt-1.5 text-sm font-medium text-red-600">{timeError}</p>}
        </div>
      </div>

      <fieldset className="mt-4">
        <legend className="mb-1.5 text-sm font-medium text-ink/80">Dias da semana</legend>
        <div className="flex flex-wrap items-center gap-1.5">
          {WEEK_ORDER.map((day) => {
            const on = program.days.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={on}
                onClick={() => edit((p) => void (p.days = on ? p.days.filter((x) => x !== day) : [...p.days, day].sort()))}
                className={`h-10 min-w-12 rounded-lg border px-2.5 text-sm font-semibold transition-colors ${on ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white text-ink/70 hover:border-ink/40'}`}
              >
                {DAY_SHORT[day]}
              </button>
            );
          })}
          <span className="ml-1 flex flex-wrap gap-x-3 gap-y-1 text-sm">
            {PRESETS.map((preset) => (
              <button key={preset.label} type="button" onClick={() => edit((p) => void (p.days = [...preset.days]))} className="text-brand underline-offset-4 hover:underline">
                {preset.label}
              </button>
            ))}
          </span>
        </div>
        {dayError && <p role="alert" className="mt-1.5 text-sm font-medium text-red-600">{dayError}</p>}
      </fieldset>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3">
        <span className="text-sm text-ink/55">
          {live ? <span className="inline-flex items-center gap-2 font-semibold text-live"><span className="size-2 rounded-full bg-live" />No ar agora</span> : 'Horário de Brasília'}
        </span>
        {confirm ? (
          <span className="flex gap-2">
            <Btn size="sm" variant="ghost" onClick={() => setConfirm(false)}>Cancelar</Btn>
            <Btn size="sm" variant="danger" onClick={() => update((d) => void (d.programs = d.programs.filter((p) => p.id !== program.id)))}>Excluir programa</Btn>
          </span>
        ) : (
          <Btn size="sm" variant="danger" onClick={() => setConfirm(true)}>
            <Trash2 className="size-4" aria-hidden="true" />
            Excluir
          </Btn>
        )}
      </div>
    </li>
  );
}

export function ProgramsSection({ draft, update, errors }: SectionProps) {
  const add = () => {
    const id = uid();
    update((d) => {
      if (!d.programs.some((p) => p.id === id)) d.programs.push({ id, name: '', days: [1, 2, 3, 4, 5], start: '08:00', end: '12:00' });
    });
  };

  return (
    <>
      <Card
        title={`Programas (${draft.programs.length})`}
        description="O site mostra apenas o programa que está no ar e troca sozinho quando chega o horário do próximo, sempre pelo horário de Brasília. Para terminar à meia-noite, use 00:00 no fim."
        aside={
          <Btn variant="primary" onClick={add}>
            <Plus className="size-4" aria-hidden="true" />
            Adicionar programa
          </Btn>
        }
      >
        {draft.programs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-ink/20 px-5 py-10 text-center">
            <p className="font-medium text-ink">Nenhum programa cadastrado</p>
            <p className="mt-1 text-sm text-ink/55">A seção de programação fica oculta no site até você adicionar o primeiro.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {draft.programs.map((p, i) => (
              <ProgramRow key={p.id} program={p} index={i} update={update} errors={errors} />
            ))}
          </ul>
        )}
      </Card>

      <Card title="Horários sem programa">
        <TextField
          label="Texto exibido quando não há programa no ar"
          value={draft.schedule.empty_text}
          onChange={(v) => update((d) => void (d.schedule.empty_text = v))}
          maxLength={120}
          hint="Aparece no player e no destaque da programação, por exemplo de madrugada."
        />
      </Card>
    </>
  );
}

export function ContactSettings({ draft, update, errors }: SectionProps) {
  const { contact, footer } = draft;
  const set = (key: keyof Content['contact']) => (value: string) => update((d) => void (d.contact[key] = value));

  const digits = contact.whatsapp_label.replace(/\D/g, '');
  const waLink = digits.length >= 10 ? `https://wa.me/${digits.length <= 11 ? `55${digits}` : digits}` : '';

  return (
    <>
      <Card title="WhatsApp" description="Deixe o link em branco para ocultar este contato no site.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Número exibido" value={contact.whatsapp_label} onChange={set('whatsapp_label')} maxLength={60} inputMode="tel" placeholder="(55) 99999-9999" />
          <div>
            <TextField label="Link do WhatsApp" value={contact.whatsapp_url} onChange={set('whatsapp_url')} error={errors['contact.whatsapp_url']} type="url" inputMode="url" placeholder="https://wa.me/55..." />
            {waLink && waLink !== contact.whatsapp_url && (
              <button type="button" onClick={() => set('whatsapp_url')(waLink)} className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-brand underline-offset-4 hover:underline">
                <Link2 className="size-4" aria-hidden="true" />
                Gerar link a partir do número
              </button>
            )}
          </div>
        </div>
      </Card>

      <Card title="Redes sociais" description="Deixe o link em branco para ocultar a rede no site.">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Facebook — nome exibido" value={contact.facebook_label} onChange={set('facebook_label')} maxLength={80} />
          <TextField label="Facebook — link" value={contact.facebook_url} onChange={set('facebook_url')} error={errors['contact.facebook_url']} type="url" inputMode="url" placeholder="https://www.facebook.com/..." />
          <TextField label="Instagram — perfil exibido" value={contact.instagram_label} onChange={set('instagram_label')} maxLength={80} placeholder="@perfil" />
          <TextField label="Instagram — link" value={contact.instagram_url} onChange={set('instagram_url')} error={errors['contact.instagram_url']} type="url" inputMode="url" placeholder="https://www.instagram.com/..." />
        </div>
      </Card>

      <Card title="Rodapé" description="Nome, slogan, frase institucional e site vêm da seção “Logo, cores e textos”.">
        <div className="grid gap-5">
          <TextField
            label="Linha final do rodapé"
            value={footer.note}
            onChange={(v) => update((d) => void (d.footer.note = v))}
            maxLength={200}
            hint={`Aparece depois de “© ${new Date().getFullYear()} ${draft.brand.name}”.`}
          />
        </div>
      </Card>
    </>
  );
}

export function AccountSection({ email, notify, onSignOut }: { email: string; notify: Notify; onSignOut: () => void }) {
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ current?: string; password?: string; repeat?: string }>({});

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!current) next.current = 'Digite a senha atual.';
    if (password.length < 8) next.password = 'Use pelo menos 8 caracteres.';
    else if (password === current) next.password = 'A nova senha precisa ser diferente da atual.';
    if (repeat !== password) next.repeat = 'As senhas não são iguais.';
    setErrors(next);
    if (next.current || next.password || next.repeat) return;

    setBusy(true);
    try {
      await changePassword(current, password);
      setCurrent('');
      setPassword('');
      setRepeat('');
      notify('success', 'Senha alterada. Use a nova senha no próximo acesso.');
    } catch (err) {
      const text = message(err);
      if (text.toLowerCase().includes('senha atual')) setErrors({ current: text });
      else notify('error', text);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Card title="Acesso" description={<>Você está conectado como <strong className="break-all font-semibold text-ink">{email}</strong>.</>}>
        <Btn onClick={onSignOut}>
          <LogOut className="size-4" aria-hidden="true" />
          Sair do painel
        </Btn>
      </Card>

      <Card title="Alterar senha" description="Recomendado no primeiro acesso. Escolha uma senha que só a equipe da rádio conheça.">
        <form onSubmit={onSubmit} noValidate className="grid max-w-md gap-4">
          <TextField label="Senha atual" type="password" autoComplete="current-password" value={current} onChange={setCurrent} error={errors.current} />
          <TextField label="Nova senha" type="password" autoComplete="new-password" value={password} onChange={setPassword} error={errors.password} hint="Mínimo de 8 caracteres." />
          <TextField label="Repita a nova senha" type="password" autoComplete="new-password" value={repeat} onChange={setRepeat} error={errors.repeat} />
          <div>
            <Btn type="submit" variant="primary" busy={busy}>
              {!busy && <KeyRound className="size-4" aria-hidden="true" />}
              Alterar senha
            </Btn>
          </div>
        </form>
      </Card>
    </>
  );
}
