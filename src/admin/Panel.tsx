import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  Images,
  LogOut,
  Monitor,
  Palette,
  Phone,
  Radio,
  CalendarClock,
  Save,
  Send,
  Smartphone,
  Tablet,
  UserCog,
  X,
} from 'lucide-react';
import type { Content } from '../lib/types';
import { mergeContent } from '../lib/content';
import { ApiError, loadAdminContent, sendContent, type AdminPayload } from '../lib/adminApi';
import { logoOf } from '../components/Brand';
import { Btn, Modal } from './ui';
import { sectionOf, validate, type SectionId } from './validate';
import { CarouselSection, IdentitySection } from './SectionsMedia';
import { AccountSection, ContactSettings, PlayerSection, ProgramsSection } from './SectionsContent';

const SECTIONS: { id: SectionId; label: string; icon: typeof Images }[] = [
  { id: 'carousel', label: 'Carrossel e fotos', icon: Images },
  { id: 'identity', label: 'Logo, cores e textos', icon: Palette },
  { id: 'player', label: 'Player e streaming', icon: Radio },
  { id: 'programs', label: 'Programação', icon: CalendarClock },
  { id: 'contact', label: 'Contato e rodapé', icon: Phone },
  { id: 'account', label: 'Minha conta', icon: UserCog },
];

const DEVICES = [
  { id: 'desktop', label: 'Computador', icon: Monitor, width: '100%' },
  { id: 'tablet', label: 'Tablet', icon: Tablet, width: '820px' },
  { id: 'phone', label: 'Celular', icon: Smartphone, width: '390px' },
] as const;

const formatDate = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(iso))
    : '';

function Preview({ draft, onClose }: { draft: Content; onClose: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef(draft);
  const [device, setDevice] = useState<(typeof DEVICES)[number]['id']>('desktop');
  latest.current = draft;

  const send = useCallback(() => {
    frame.current?.contentWindow?.postMessage({ type: 'rv-preview-data', data: latest.current }, window.location.origin);
  }, []);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.source === frame.current?.contentWindow && e.data?.type === 'rv-preview-ready') send();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('message', onMessage);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('keydown', onKey);
    };
  }, [send, onClose]);

  useEffect(send, [draft, send]);

  const width = DEVICES.find((d) => d.id === device)!.width;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-ink" role="dialog" aria-modal="true" aria-label="Prévia do site">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 text-white">
        <div className="min-w-0">
          <p className="font-semibold">Prévia</p>
          <p className="truncate text-xs text-white/60">É assim que o site ficará. Nada foi publicado ainda.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden rounded-xl bg-white/10 p-1 md:flex" role="group" aria-label="Tamanho da tela">
            {DEVICES.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDevice(d.id)}
                aria-pressed={device === d.id}
                className={`inline-flex h-9 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${
                  device === d.id ? 'bg-white text-ink' : 'text-white/70 hover:text-white'
                }`}
              >
                <d.icon className="size-4" aria-hidden="true" />
                {d.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-ink">
            <X className="size-4" aria-hidden="true" />
            Fechar prévia
          </button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1 justify-center overflow-auto bg-[#1b2030] md:p-4">
        <iframe
          ref={frame}
          src="/?preview=1"
          title="Prévia do site da rádio"
          allow="autoplay"
          className="h-full w-full max-w-full bg-deep transition-[width] duration-300 md:rounded-xl md:shadow-2xl"
          style={{ width }}
        />
      </div>
    </div>
  );
}

export default function Panel({ email, onSignOut }: { email: string; onSignOut: (message?: string) => void }) {
  const [draft, setDraft] = useState<Content | null>(null);
  const [saved, setSaved] = useState('');
  const [published, setPublished] = useState('');
  const [publishedAt, setPublishedAt] = useState<string | null>(null);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState<'save' | 'publish' | 'discard' | null>(null);
  const [section, setSection] = useState<SectionId>('carousel');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirm, setConfirm] = useState<'publish' | 'discard' | null>(null);
  const [toast, setToast] = useState<{ kind: 'success' | 'error'; message: string; id: number } | null>(null);

  const notify = useCallback((kind: 'success' | 'error', message: string) => setToast({ kind, message, id: Date.now() }), []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), toast.kind === 'error' ? 8000 : 4500);
    return () => window.clearTimeout(t);
  }, [toast]);

  const apply = useCallback((payload: AdminPayload) => {
    const d = mergeContent(payload.draft);
    setDraft(d);
    setSaved(JSON.stringify(d));
    setPublished(payload.published ? JSON.stringify(mergeContent(payload.published)) : '');
    setPublishedAt(payload.published_updated_at);
  }, []);

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) return onSignOut('Sua sessão expirou. Entre novamente.');
      if (err instanceof ApiError && err.status === 403) return onSignOut('Esta conta não tem acesso ao painel.');
      notify('error', err instanceof Error ? err.message : 'Algo deu errado. Tente novamente.');
    },
    [notify, onSignOut],
  );

  const load = useCallback(async () => {
    setLoadError('');
    try {
      apply(await loadAdminContent());
    } catch (err) {
      if (err instanceof ApiError && (err.status === 401 || err.status === 403)) handleError(err);
      else setLoadError(err instanceof Error ? err.message : 'Não foi possível carregar o conteúdo.');
    }
  }, [apply, handleError]);

  useEffect(() => {
    load();
  }, [load]);

  const update = useCallback((fn: (d: Content) => void) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = JSON.parse(JSON.stringify(prev)) as Content;
      fn(next);
      return next;
    });
  }, []);

  const errors = useMemo(() => (draft ? validate(draft) : {}), [draft]);
  const errorKeys = Object.keys(errors);
  const dirty = !!draft && JSON.stringify(draft) !== saved;
  const unpublished = saved !== published;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const blockedByErrors = () => {
    if (!errorKeys.length) return false;
    setSection(sectionOf(errorKeys[0]));
    notify('error', 'Corrija os campos destacados em vermelho antes de continuar.');
    return true;
  };

  const persist = async (action: 'save' | 'publish') => {
    if (!draft || blockedByErrors()) return;
    setBusy(action);
    try {
      apply(await sendContent(action, draft));
      notify('success', action === 'publish' ? 'Publicado! Já está no ar para todos os ouvintes.' : 'Alterações salvas na nuvem. Ainda não estão públicas.');
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(null);
    }
  };

  const discard = async () => {
    setBusy('discard');
    try {
      apply(await sendContent('discard'));
      notify('success', 'Rascunho descartado. O painel voltou à versão publicada.');
    } catch (err) {
      handleError(err);
    } finally {
      setBusy(null);
    }
  };

  const status = dirty
    ? { dot: 'bg-amber-500', text: 'Alterações não salvas' }
    : unpublished
      ? { dot: 'bg-brand', text: 'Rascunho salvo · ainda não publicado' }
      : { dot: 'bg-emerald-500', text: publishedAt ? `Tudo publicado · ${formatDate(publishedAt)}` : 'Tudo publicado' };

  if (!draft) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper px-4 text-ink">
        {loadError ? (
          <div className="max-w-sm text-center" role="alert">
            <AlertTriangle className="mx-auto size-8 text-amber-500" aria-hidden="true" />
            <p className="mt-3 font-semibold">Não foi possível carregar o painel</p>
            <p className="mt-1 text-sm text-ink/60">{loadError}</p>
            <div className="mt-5 flex justify-center gap-2">
              <Btn variant="primary" onClick={load}>Tentar novamente</Btn>
              <Btn onClick={() => onSignOut()}>Sair</Btn>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-sm text-ink/60" role="status">
            <span className="size-5 animate-spin rounded-full border-2 border-ink/15 border-t-brand" />
            Carregando conteúdo da rádio…
          </div>
        )}
      </div>
    );
  }

  const sectionErrors = (id: SectionId) => errorKeys.filter((k) => sectionOf(k) === id).length;
  const props = { draft, update, errors, notify };

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-30 border-b border-ink/10 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-11 shrink-0 place-items-center rounded-xl bg-deep px-3">
              <img src={logoOf(draft)} alt={draft.brand.name || 'Rádio Verônica'} className="h-8 w-auto object-contain" />
            </span>
            <span className="hidden rounded-full bg-ink/5 px-2.5 py-1 text-[0.66rem] font-semibold uppercase tracking-[0.18em] text-ink/60 sm:inline">Painel</span>
          </div>
          <div className="flex items-center gap-1.5">
            <a href="/" target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-ink/70 hover:bg-ink/5 hover:text-ink">
              <ExternalLink className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">Ver site no ar</span>
              <span className="sm:hidden">Site</span>
            </a>
            <Btn variant="ghost" size="sm" onClick={() => onSignOut()}>
              <LogOut className="size-4" aria-hidden="true" />
              Sair
            </Btn>
          </div>
        </div>
        <nav aria-label="Seções do painel" className="border-t border-ink/10 lg:hidden">
          <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none]">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSection(s.id)}
                aria-current={section === s.id ? 'page' : undefined}
                className={`relative inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-medium ${
                  section === s.id ? 'bg-ink text-white' : 'text-ink/65 hover:bg-ink/5'
                }`}
              >
                {s.label}
                {sectionErrors(s.id) > 0 && <span className="size-2 rounded-full bg-red-500" aria-label="contém erros" />}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <div className="mx-auto max-w-6xl gap-8 px-4 pb-44 pt-6 sm:px-6 sm:pb-36 lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:pt-8">
        <nav aria-label="Seções do painel" className="hidden lg:block">
          <ul className="sticky top-24 space-y-1">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => setSection(s.id)}
                  aria-current={section === s.id ? 'page' : undefined}
                  className={`flex h-11 w-full items-center gap-3 rounded-xl px-3.5 text-left text-[0.95rem] font-medium transition-colors ${
                    section === s.id ? 'bg-ink text-white' : 'text-ink/70 hover:bg-ink/5 hover:text-ink'
                  }`}
                >
                  <s.icon className="size-[1.1rem] shrink-0" aria-hidden="true" />
                  <span className="flex-1 truncate">{s.label}</span>
                  {sectionErrors(s.id) > 0 && <span className="size-2 rounded-full bg-red-500" aria-label="contém erros" />}
                </button>
              </li>
            ))}
            <li className="px-3.5 pt-4 text-xs leading-relaxed text-ink/45">Conectado como<br /><span className="break-all font-medium text-ink/65">{email}</span></li>
          </ul>
        </nav>

        <main className="min-w-0 space-y-5">
          <h1 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">{SECTIONS.find((s) => s.id === section)!.label}</h1>
          {section === 'carousel' && <CarouselSection {...props} />}
          {section === 'identity' && <IdentitySection {...props} />}
          {section === 'player' && <PlayerSection {...props} />}
          {section === 'programs' && <ProgramsSection {...props} />}
          {section === 'contact' && <ContactSettings {...props} />}
          {section === 'account' && <AccountSection email={email} notify={notify} onSignOut={() => onSignOut()} />}
        </main>
      </div>

      {/* Ações principais, sempre à mão */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 text-sm" role="status">
            <span className={`size-2.5 shrink-0 rounded-full ${status.dot}`} />
            <span className="truncate font-medium text-ink/80">{status.text}</span>
            {(dirty || unpublished) && published && (
              <button type="button" onClick={() => setConfirm('discard')} disabled={!!busy} className="shrink-0 text-ink/50 underline underline-offset-4 hover:text-ink disabled:opacity-50">
                Descartar
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2 sm:flex">
            <Btn onClick={() => persist('save')} busy={busy === 'save'} disabled={!dirty || !!busy} aria-label="Salvar alterações">
              {busy !== 'save' && <Save className="size-4" aria-hidden="true" />}
              <span className="sm:hidden">Salvar</span>
              <span className="hidden sm:inline">Salvar alterações</span>
            </Btn>
            <Btn onClick={() => setPreviewOpen(true)} disabled={!!busy} aria-label="Visualizar prévia">
              <Eye className="size-4" aria-hidden="true" />
              <span className="sm:hidden">Prévia</span>
              <span className="hidden sm:inline">Visualizar prévia</span>
            </Btn>
            <Btn
              variant="publish"
              onClick={() => !blockedByErrors() && setConfirm('publish')}
              busy={busy === 'publish'}
              disabled={!!busy}
              aria-label="Publicar imediatamente"
            >
              {busy !== 'publish' && <Send className="size-4" aria-hidden="true" />}
              <span className="sm:hidden">Publicar</span>
              <span className="hidden sm:inline">Publicar imediatamente</span>
            </Btn>
          </div>
        </div>
      </div>

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-[80] flex justify-center px-4">
          <div
            key={toast.id}
            role={toast.kind === 'error' ? 'alert' : 'status'}
            className={`rv-rise pointer-events-auto flex max-w-md items-start gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-white shadow-2xl ${
              toast.kind === 'error' ? 'bg-red-600' : 'bg-ink'
            }`}
          >
            {toast.kind === 'error' ? <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-400" aria-hidden="true" />}
            <span>{toast.message}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Fechar aviso" className="-mr-1 shrink-0 opacity-70 hover:opacity-100">
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {confirm === 'publish' && (
        <Modal
          title="Publicar agora?"
          onClose={() => setConfirm(null)}
          footer={
            <>
              <Btn onClick={() => setConfirm(null)}>Continuar editando</Btn>
              <Btn
                variant="publish"
                onClick={() => {
                  setConfirm(null);
                  persist('publish');
                }}
              >
                <Send className="size-4" aria-hidden="true" />
                Publicar imediatamente
              </Btn>
            </>
          }
        >
          Tudo o que você editou passa a valer na hora para todos os ouvintes, em qualquer aparelho.
        </Modal>
      )}

      {confirm === 'discard' && (
        <Modal
          title="Descartar o rascunho?"
          onClose={() => setConfirm(null)}
          footer={
            <>
              <Btn onClick={() => setConfirm(null)}>Manter rascunho</Btn>
              <Btn
                variant="danger"
                onClick={() => {
                  setConfirm(null);
                  discard();
                }}
              >
                Descartar alterações
              </Btn>
            </>
          }
        >
          O painel volta a ficar igual ao site que está no ar. As alterações não publicadas serão perdidas.
        </Modal>
      )}

      {previewOpen && <Preview draft={draft} onClose={() => setPreviewOpen(false)} />}
    </div>
  );
}
